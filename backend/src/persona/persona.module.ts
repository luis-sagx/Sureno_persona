import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { Persona } from './entities/persona.entity';
import { PersonaController } from './persona.controller';
import { PersonaService } from './persona.service';

@Module({ imports: [AuthModule, TypeOrmModule.forFeature([Persona])], controllers: [PersonaController], providers: [PersonaService] })
export class PersonaModule {}
