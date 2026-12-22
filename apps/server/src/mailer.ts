/** Sends the sign-in link. Gmail SMTP for the POC will implement this later; no domain yet. */
export interface Mailer {
  sendSignInLink(to: string, link: string): Promise<void>;
}

/** Keeps sent links in memory so tests can read them. */
export class MemoryMailer implements Mailer {
  readonly sent: { to: string; link: string }[] = [];
  async sendSignInLink(to: string, link: string): Promise<void> {
    this.sent.push({ to, link });
  }
}

/** Local development: prints the link to the server console. Never use with real participants. */
export class ConsoleMailer implements Mailer {
  async sendSignInLink(to: string, link: string): Promise<void> {
    console.log(`[dev mail] sign-in link for ${to}: ${link}`);
  }
}
