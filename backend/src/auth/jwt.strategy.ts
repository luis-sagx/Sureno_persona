import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { DataSource, Repository } from 'typeorm';
import { Usuario } from './entities/usuario.entity';

interface JwtPayload {
  sub?: string;
  username?: string;
}

export interface AuthenticatedUser {
  id_usuario: string;
  username: string;
  roles: string[];
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService,
    @InjectRepository(Usuario) private readonly usuarios: Repository<Usuario>,
    private readonly db: DataSource,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.getOrThrow<string>('JWT_SECRET'),
    });
  }

  async validate(payload: JwtPayload): Promise<AuthenticatedUser> {
    if (!payload?.sub || !payload.username) {
      throw new UnauthorizedException('Token inválido');
    }

    const usuario = await this.usuarios.findOneBy({ id_usuario: payload.sub });
    if (
      !usuario ||
      usuario.username !== payload.username ||
      !usuario.estado ||
      !usuario.correo_verificado
    ) {
      throw new UnauthorizedException('Cuenta no autorizada');
    }

    const asignaciones: Array<{ nombre: string }> = await this.db.query(
      `SELECT r.nombre
       FROM usuario_rol ur
       JOIN rol r ON r.id_rol = ur.id_rol
       WHERE ur.id_usuario = $1 AND ur.estado = TRUE`,
      [usuario.id_usuario],
    );

    return {
      id_usuario: usuario.id_usuario,
      username: usuario.username,
      roles: asignaciones.map(({ nombre }) => nombre),
    };
  }
}
