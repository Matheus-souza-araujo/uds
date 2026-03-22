export interface SendEmailOptions {
  to: string;
  subject: string;
  body: string;
  html?: string;
}

export abstract class EmailProviderAbstract {
  abstract send(options: SendEmailOptions): Promise<boolean>;
}
