import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreatePersonaDto } from './create-persona.dto';
import { UpdatePersonaDto } from './update-persona.dto';

describe('Persona DTO validation', () => {
  it('accepts a valid persona creation payload', async () => {
    const dto = plainToInstance(CreatePersonaDto, {
      nombres: 'Ana', apellidos: 'Sur', identificacion: 'ID-1', correo: 'ana@test.local', telefono: '0999999999', estado: true,
    });
    await expect(validate(dto)).resolves.toHaveLength(0);
  });

  it('rejects invalid email, missing names and non-boolean state', async () => {
    const dto = plainToInstance(CreatePersonaDto, {
      nombres: '', apellidos: '', identificacion: 'ID-1', correo: 'not-an-email', estado: 'yes',
    });
    const errors = await validate(dto);
    expect(errors.map((error) => error.property)).toEqual(expect.arrayContaining(['nombres', 'apellidos', 'correo', 'estado']));
  });

  it('allows partial update payloads', async () => {
    const dto = plainToInstance(UpdatePersonaDto, { nombres: 'Ana' });
    await expect(validate(dto)).resolves.toHaveLength(0);
  });
});
