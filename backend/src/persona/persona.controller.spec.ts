import { PersonaController } from './persona.controller';
import { PersonaService } from './persona.service';

describe('PersonaController', () => {
  it('delegates CRUD operations to PersonaService', async () => {
    const service = {
      create: jest.fn().mockResolvedValue({ id_persona: 'p1' }),
      findAll: jest.fn().mockResolvedValue([]),
      findOne: jest.fn().mockResolvedValue({ id_persona: 'p1' }),
      update: jest.fn().mockResolvedValue({ id_persona: 'p1' }),
      remove: jest.fn().mockResolvedValue(undefined),
    };
    const controller = new PersonaController(service as unknown as PersonaService);
    const createDto = { nombres: 'Ana' } as any;
    const updateDto = { apellidos: 'Sur' } as any;

    await expect(controller.create(createDto)).resolves.toEqual({ id_persona: 'p1' });
    await expect(controller.findAll()).resolves.toEqual([]);
    await expect(controller.findOne('p1')).resolves.toEqual({ id_persona: 'p1' });
    await expect(controller.update('p1', updateDto)).resolves.toEqual({ id_persona: 'p1' });
    await expect(controller.remove('p1')).resolves.toBeUndefined();
    expect(service.create).toHaveBeenCalledWith(createDto);
    expect(service.findOne).toHaveBeenCalledWith('p1');
    expect(service.update).toHaveBeenCalledWith('p1', updateDto);
    expect(service.remove).toHaveBeenCalledWith('p1');
  });
});
