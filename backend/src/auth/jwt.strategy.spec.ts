import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DataSource, Repository } from 'typeorm';
import { Usuario } from './entities/usuario.entity';
import { JwtStrategy } from './jwt.strategy';

describe('JwtStrategy', () => {
  const config = { getOrThrow: jest.fn().mockReturnValue('test-jwt-secret') };
  const users = { findOneBy: jest.fn() };
  const db = { query: jest.fn() };
  let strategy: JwtStrategy;

  beforeEach(() => {
    jest.clearAllMocks();
    config.getOrThrow.mockReturnValue('test-jwt-secret');
    strategy = new JwtStrategy(config as unknown as ConfigService, users as unknown as Repository<Usuario>, db as unknown as DataSource);
  });

  it('requires both subject and username in the token payload', async () => {
    await expect(strategy.validate({})).rejects.toThrow(UnauthorizedException);
    await expect(strategy.validate({ sub: 'u1' })).rejects.toThrow(UnauthorizedException);
    await expect(strategy.validate({ username: 'ana' })).rejects.toThrow(UnauthorizedException);
    expect(users.findOneBy).not.toHaveBeenCalled();
  });

  it('rejects unknown users, username mismatch, inactive and unverified accounts', async () => {
    users.findOneBy.mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ id_usuario: 'u1', username: 'otro', estado: true, correo_verificado: true })
      .mockResolvedValueOnce({ id_usuario: 'u1', username: 'ana', estado: false, correo_verificado: true })
      .mockResolvedValueOnce({ id_usuario: 'u1', username: 'ana', estado: true, correo_verificado: false });
    const payload = { sub: 'u1', username: 'ana' };
    for (let i = 0; i < 4; i++) await expect(strategy.validate(payload)).rejects.toThrow(UnauthorizedException);
    expect(db.query).not.toHaveBeenCalled();
  });

  it('loads the user current roles from active assignments', async () => {
    users.findOneBy.mockResolvedValue({ id_usuario: 'u1', username: 'ana', estado: true, correo_verificado: true });
    db.query.mockResolvedValue([{ nombre: 'LECTOR' }, { nombre: 'ADMINISTRADOR' }]);
    await expect(strategy.validate({ sub: 'u1', username: 'ana' })).resolves.toEqual({
      id_usuario: 'u1', username: 'ana', roles: ['LECTOR', 'ADMINISTRADOR'],
    });
    expect(db.query).toHaveBeenCalledWith(expect.stringContaining('ur.estado = TRUE'), ['u1']);
  });

  it('returns an empty role list when the user has no active assignments', async () => {
    users.findOneBy.mockResolvedValue({ id_usuario: 'u1', username: 'ana', estado: true, correo_verificado: true });
    db.query.mockResolvedValue([]);
    await expect(strategy.validate({ sub: 'u1', username: 'ana' })).resolves.toMatchObject({ roles: [] });
  });
});
