import { BadRequestException, ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { hash } from 'bcryptjs';
import { DataSource, Repository } from 'typeorm';
import { Persona } from '../persona/entities/persona.entity';
import { CodigoService } from './codigo.service';
import { LoginDto } from './dto/login.dto';
import { RegistroDto } from './dto/registro.dto';
import { VerificarDto } from './dto/verificar.dto';
import { AuthService } from './auth.service';
import { MailService } from './mail.service';
import { Usuario } from './entities/usuario.entity';
import { VerificacionUsuario } from './entities/verificacion-usuario.entity';

describe('AuthService', () => {
  const registro: RegistroDto = {
    nombres: 'Ana', apellidos: 'Sur', identificacion: 'ID-1', correo: 'ana@test.local',
    username: 'ana', password: 'ClaveSegura2026!',
  };
  let manager: Record<string, jest.Mock>;
  let db: Record<string, jest.Mock>;
  let users: Record<string, jest.Mock>;
  let jwt: Record<string, jest.Mock>;
  let codigo: Record<string, jest.Mock>;
  let mail: Record<string, jest.Mock>;
  let service: AuthService;

  beforeEach(() => {
    manager = {
      findOne: jest.fn().mockResolvedValue(null),
      query: jest.fn().mockResolvedValue([{ id_rol: 'role-1' }]),
      create: jest.fn((_entity: unknown, value: Record<string, unknown>) => ({ ...value })),
      save: jest.fn(async (entity: unknown, value: Record<string, unknown>) => {
        if (entity === Persona) return { ...value, id_persona: 'persona-1' };
        if (entity === Usuario) return { ...value, id_usuario: 'usuario-1' };
        return value;
      }),
      update: jest.fn().mockResolvedValue(undefined),
      getRepository: jest.fn(),
    };
    db = {
      transaction: jest.fn((operation: (transactionManager: Record<string, jest.Mock>) => unknown) => operation(manager)),
      query: jest.fn().mockResolvedValue([{ username: 'ana' }]),
    };
    users = { findOneBy: jest.fn() };
    jwt = { signAsync: jest.fn().mockResolvedValue('jwt-token') };
    codigo = {
      generar: jest.fn().mockReturnValue('123456'),
      resumen: jest.fn().mockReturnValue('hmac-hash'),
      coincide: jest.fn().mockReturnValue(true),
    };
    mail = { enviarCodigo: jest.fn().mockResolvedValue(undefined) };
    service = new AuthService(
      db as unknown as DataSource,
      users as unknown as Repository<Usuario>,
      jwt as unknown as JwtService,
      codigo as unknown as CodigoService,
      mail as unknown as MailService,
    );
  });

  it('registra persona, usuario, rol y código con correo enviado', async () => {
    const result = await service.registrar(registro);
    expect(result).toMatchObject({ id_usuario: 'usuario-1', verificado: false, correo_enviado: true });
    expect(manager.save).toHaveBeenCalledTimes(4);
    const usuarioGuardado = manager.create.mock.calls.find(([entity]) => entity === Usuario)?.[1];
    expect(usuarioGuardado.password_hash).not.toBe(registro.password);
    expect(usuarioGuardado.correo_verificado).toBe(false);
    const verificacion = manager.create.mock.calls.find(([entity]) => entity === VerificacionUsuario)?.[1];
    expect(verificacion).toMatchObject({ codigo_hash: 'hmac-hash', intentos: 0, usado: false });
    expect(verificacion.vence_en.getTime()).toBeGreaterThan(Date.now());
  });

  it('rechaza identificación duplicada antes de guardar', async () => {
    manager.findOne.mockResolvedValueOnce({ id_persona: 'existing' });
    await expect(service.registrar(registro)).rejects.toThrow(ConflictException);
    expect(manager.save).not.toHaveBeenCalled();
  });

  it('rechaza username duplicado antes de guardar', async () => {
    manager.findOne.mockResolvedValueOnce(null).mockResolvedValueOnce({ id_usuario: 'existing' });
    await expect(service.registrar(registro)).rejects.toThrow(ConflictException);
    expect(manager.save).not.toHaveBeenCalled();
  });

  it('exige el rol LECTOR configurado', async () => {
    manager.query.mockResolvedValue([]);
    await expect(service.registrar(registro)).rejects.toThrow(BadRequestException);
  });

  it('traduce una violación única de base de datos a conflicto', async () => {
    db.transaction.mockRejectedValue({ code: '23505' });
    await expect(service.registrar(registro)).rejects.toThrow(ConflictException);
  });

  it('confirma la cuenta aunque el correo no pueda entregarse', async () => {
    mail.enviarCodigo.mockRejectedValue(new Error('SMTP offline'));
    const result = await service.registrar(registro);
    expect(result).toMatchObject({ correo_enviado: false });
    expect(result.mensaje).toContain('/auth/reenviar');
  });

  it('responde igual al reenviar para usuario inexistente o ya verificado', async () => {
    users.findOneBy.mockResolvedValueOnce(null).mockResolvedValueOnce({ correo_verificado: true });
    const expected = { mensaje: 'Si la cuenta está pendiente, se procesará el reenvío.' };
    await expect(service.reenviar('missing')).resolves.toEqual(expected);
    await expect(service.reenviar('verified')).resolves.toEqual(expected);
    expect(db.transaction).not.toHaveBeenCalled();
  });

  it('invalida el código anterior y envía uno nuevo a la persona pendiente', async () => {
    users.findOneBy.mockResolvedValue({ id_usuario: 'u1', id_persona: 'p1', correo_verificado: false });
    manager.findOne.mockResolvedValue({ correo: 'ana@test.local' });
    const result = await service.reenviar('ana');
    expect(manager.update).toHaveBeenCalledWith(VerificacionUsuario, { id_usuario: 'u1', usado: false }, { usado: true });
    expect(mail.enviarCodigo).toHaveBeenCalledWith('ana@test.local', '123456');
    expect(result.mensaje).toContain('Si la cuenta está pendiente');
  });

  it('no revela si una cuenta existe durante la verificación', async () => {
    manager.findOne.mockResolvedValueOnce(null).mockResolvedValueOnce({ correo_verificado: true });
    const dto: VerificarDto = { username: 'ana', codigo: '123456' };
    await expect(service.verificar(dto)).rejects.toThrow(BadRequestException);
    await expect(service.verificar(dto)).rejects.toThrow(BadRequestException);
  });

  it('rechaza código ausente, vencido o con cinco intentos', async () => {
    const query = { where: jest.fn().mockReturnThis(), orderBy: jest.fn().mockReturnThis(), setLock: jest.fn().mockReturnThis(), getOne: jest.fn() };
    manager.findOne.mockResolvedValue({ id_usuario: 'u1', correo_verificado: false });
    manager.getRepository.mockReturnValue({ createQueryBuilder: jest.fn().mockReturnValue(query) });
    query.getOne.mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ intentos: 0, vence_en: new Date(Date.now() - 1) })
      .mockResolvedValueOnce({ intentos: 5, vence_en: new Date(Date.now() + 60000) });
    const dto: VerificarDto = { username: 'ana', codigo: '123456' };
    for (let i = 0; i < 3; i++) await expect(service.verificar(dto)).rejects.toThrow(BadRequestException);
    expect(codigo.coincide).not.toHaveBeenCalled();
  });

  it('incrementa intentos al recibir un código incorrecto', async () => {
    const verification = { intentos: 2, vence_en: new Date(Date.now() + 60000), codigo_hash: 'stored', usado: false };
    const query = { where: jest.fn().mockReturnThis(), orderBy: jest.fn().mockReturnThis(), setLock: jest.fn().mockReturnThis(), getOne: jest.fn().mockResolvedValue(verification) };
    manager.findOne.mockResolvedValue({ id_usuario: 'u1', correo_verificado: false });
    manager.getRepository.mockReturnValue({ createQueryBuilder: jest.fn().mockReturnValue(query) });
    codigo.coincide.mockReturnValue(false);
    await expect(service.verificar({ username: 'ana', codigo: '000000' })).rejects.toThrow(BadRequestException);
    expect(verification.intentos).toBe(3);
    expect(manager.save).toHaveBeenCalledWith(verification);
  });

  it('verifica el correo y consume el código correcto', async () => {
    const verification = { intentos: 0, vence_en: new Date(Date.now() + 60000), codigo_hash: 'stored', usado: false };
    const user = { id_usuario: 'u1', correo_verificado: false };
    const query = { where: jest.fn().mockReturnThis(), orderBy: jest.fn().mockReturnThis(), setLock: jest.fn().mockReturnThis(), getOne: jest.fn().mockResolvedValue(verification) };
    manager.findOne.mockResolvedValue(user);
    manager.getRepository.mockReturnValue({ createQueryBuilder: jest.fn().mockReturnValue(query) });
    await expect(service.verificar({ username: 'ana', codigo: '123456' })).resolves.toMatchObject({ mensaje: expect.stringContaining('Correo verificado') });
    expect(verification.usado).toBe(true);
    expect(user.correo_verificado).toBe(true);
    expect(manager.save).toHaveBeenCalledWith(user);
  });

  it('impide login de usuario inexistente, inactivo o sin correo verificado', async () => {
    users.findOneBy.mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ estado: false, correo_verificado: true })
      .mockResolvedValueOnce({ estado: true, correo_verificado: false });
    const dto: LoginDto = { username: 'ana', password: 'ClaveSegura2026!' };
    for (let i = 0; i < 3; i++) await expect(service.login(dto)).rejects.toThrow(UnauthorizedException);
    expect(jwt.signAsync).not.toHaveBeenCalled();
  });

  it('emite JWT tras validar contraseña y correo', async () => {
    const passwordHash = await hash('ClaveSegura2026!', 4);
    users.findOneBy.mockResolvedValue({ id_usuario: 'u1', username: 'ana', estado: true, correo_verificado: true, password_hash: passwordHash });
    const result = await service.login({ username: 'ana', password: 'ClaveSegura2026!' });
    expect(result).toEqual({ access_token: 'jwt-token' });
    expect(jwt.signAsync).toHaveBeenCalledWith({ sub: 'u1', username: 'ana' });
  });

  it('rechaza una contraseña equivocada y devuelve usuarios sin credenciales', async () => {
    users.findOneBy.mockResolvedValue({ id_usuario: 'u1', username: 'ana', estado: true, correo_verificado: true, password_hash: await hash('ClaveSegura2026!', 4) });
    await expect(service.login({ username: 'ana', password: 'wrong' })).rejects.toThrow(UnauthorizedException);
    await expect(service.listarUsuarios()).resolves.toEqual([{ username: 'ana' }]);
    expect(db.query.mock.calls[0][0]).not.toContain('password_hash,');
  });

});
