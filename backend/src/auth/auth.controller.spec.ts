import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { RegistroDto } from './dto/registro.dto';
import { VerificarDto } from './dto/verificar.dto';
import { LoginDto } from './dto/login.dto';
import { ReenviarDto } from './dto/reenviar.dto';

describe('AuthController', () => {
  it('delegates each endpoint to its auth service operation', async () => {
    const service = {
      registrar: jest.fn().mockResolvedValue({ ok: 'registro' }),
      verificar: jest.fn().mockResolvedValue({ ok: 'verificar' }),
      reenviar: jest.fn().mockResolvedValue({ ok: 'reenviar' }),
      login: jest.fn().mockResolvedValue({ access_token: 'jwt' }),
      listarUsuarios: jest.fn().mockResolvedValue([]),
    };
    const controller = new AuthController(service as unknown as AuthService);
    const registro: RegistroDto = {
      nombres: 'Ana', apellidos: 'Sur', identificacion: 'ID-1', correo: 'ana@test.local',
      username: 'ana', password: 'secret',
    };
    const verificar: VerificarDto = { username: 'ana', codigo: '123456' };
    const login: LoginDto = { username: 'ana', password: 'secret' };
    const reenviar: ReenviarDto = { username: 'ana' };
    const request = { user: { id_usuario: 'u1' } };

    await expect(controller.registro(registro)).resolves.toEqual({ ok: 'registro' });
    await expect(controller.verificar(verificar)).resolves.toEqual({ ok: 'verificar' });
    await expect(controller.reenviar(reenviar)).resolves.toEqual({ ok: 'reenviar' });
    await expect(controller.login(login)).resolves.toEqual({ access_token: 'jwt' });
    expect(controller.perfil(request)).toBe(request.user);
    await expect(controller.usuarios()).resolves.toEqual([]);
    expect(service.registrar).toHaveBeenCalledWith(registro);
    expect(service.verificar).toHaveBeenCalledWith(verificar);
    expect(service.reenviar).toHaveBeenCalledWith(reenviar.username);
    expect(service.login).toHaveBeenCalledWith(login);
    expect(service.listarUsuarios).toHaveBeenCalledTimes(1);
  });
});
