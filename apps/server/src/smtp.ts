import { connect as tlsConnect } from "node:tls";
import type { Duplex } from "node:stream";
import type { Mailer } from "./mailer.js";

export interface SmtpOptions {
  user: string;
  pass: string;
  host?: string;
  port?: number;
  /** Injected in tests. The default is TLS from the first byte (port 465), with certificate checks. */
  open?: (host: string, port: number) => Duplex;
}

/** Just enough SMTP to send one sign-in link, for example through Gmail with an app password. */
export class SmtpMailer implements Mailer {
  constructor(private readonly opts: SmtpOptions) {}

  async sendSignInLink(to: string, link: string): Promise<void> {
    if (/[\r\n<>\s]/.test(to)) throw new Error("bad_address");
    const host = this.opts.host ?? "smtp.gmail.com";
    const socket = this.opts.open?.(host, this.opts.port ?? 465) ?? tlsConnect({ host, port: this.opts.port ?? 465, servername: host });
    let buffer = "";
    let wake: (() => void) | undefined;
    let failed: Error | undefined;
    const fail = (e: Error) => { failed ??= e; wake?.(); };
    socket.setEncoding("utf8");
    socket.on("data", (d: string) => { buffer += d; wake?.(); });
    socket.on("error", fail);
    socket.on("close", () => fail(new Error("smtp_closed")));
    const timer = setTimeout(() => { fail(new Error("smtp_timeout")); socket.destroy(); }, 20_000);

    // A reply ends with a line "NNN text"; continuation lines use "NNN-".
    const expect = async (code: string) => {
      for (;;) {
        const m = /^(\d{3}) .*\r?\n/m.exec(buffer);
        if (m) {
          buffer = buffer.slice(m.index + m[0].length);
          if (m[1] !== code) throw new Error(`smtp_${m[1]}`);
          return;
        }
        if (failed) throw failed;
        await new Promise<void>((r) => (wake = r));
      }
    };
    const say = async (line: string, code: string) => { socket.write(`${line}\r\n`); await expect(code); };

    try {
      await expect("220");
      await say("EHLO mycompass", "250");
      await say(`AUTH PLAIN ${Buffer.from(`\0${this.opts.user}\0${this.opts.pass}`).toString("base64")}`, "235");
      await say(`MAIL FROM:<${this.opts.user}>`, "250");
      await say(`RCPT TO:<${to}>`, "250");
      await say("DATA", "354");
      await say(
        [`From: MyCompass <${this.opts.user}>`, `To: <${to}>`, "Subject: Your MyCompass sign-in link", `Date: ${new Date().toUTCString()}`,
          "MIME-Version: 1.0", "Content-Type: text/plain; charset=utf-8", "",
          "Open this link to sign in. It works once and expires in 15 minutes.", "", link, "",
          "If you did not ask for it, you can ignore this message.", "."].join("\r\n"),
        "250",
      );
      socket.write("QUIT\r\n");
    } finally {
      clearTimeout(timer);
      socket.end();
    }
  }
}
