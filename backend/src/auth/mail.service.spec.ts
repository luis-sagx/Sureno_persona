import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import { MailService } from './mail.service';

describe('MailService', () => {
  const config = { get: jest.fn() };
  const transport = { sendMail: jest.fn().mockResolvedValue(undefined) };
  let service: MailService;
  let createTransport: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    config.get.mockReturnValue(undefined);
    createTransport = jest.spyOn(nodemailer, 'createTransport')
      .mockReturnValue(transport as unknown as nodemailer.Transporter);
    service = new MailService(config as unknown as ConfigService);
  });

  afterEach(() => createTransport.mockRestore());

  it('sends the six digit code through local Mailpit defaults', async () => {
    await service.enviarCodigo('ana@test.local', '123456');
    expect(createTransport).toHaveBeenCalledWith({ host: '127.0.0.1', port: 1025, secure: false });
    expect(transport.sendMail).toHaveBeenCalledWith(expect.objectContaining({
      to: 'ana@test.local', subject: expect.stringContaining('verificación'), text: expect.stringContaining('123456'),
    }));
  });

  it('uses configured SMTP host and port', async () => {
    config.get.mockImplementation((key: string) => ({ SMTP_HOST: 'mail.internal', SMTP_PORT: '2525' })[key]);
    await service.enviarCodigo('beto@test.local', '654321');
    expect(createTransport).toHaveBeenCalledWith({ host: 'mail.internal', port: 2525, secure: false });
  });
});
