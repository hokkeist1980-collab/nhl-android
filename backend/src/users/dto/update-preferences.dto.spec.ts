import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { UpdatePreferencesDto } from './update-preferences.dto';

const pipe = new ValidationPipe({ whitelist: true, transform: true });

function transform(value: unknown) {
  return pipe.transform(value, { type: 'body', metatype: UpdatePreferencesDto });
}

describe('UpdatePreferencesDto', () => {
  it('strips unknown properties such as userId', async () => {
    const result = await transform({ notificationsEnabled: true, userId: 'attacker', extra: 'x' });
    expect(result).toEqual({ notificationsEnabled: true });
  });

  it('rejects a non-boolean notificationsEnabled', async () => {
    await expect(transform({ notificationsEnabled: 'yes' })).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects malformed time zones', async () => {
    await expect(transform({ timezone: 'not a timezone!' })).rejects.toBeInstanceOf(BadRequestException);
  });

  it('accepts a valid payload', async () => {
    const result = await transform({ notificationsEnabled: false, timezone: 'Europe/Moscow' });
    expect(result).toEqual({ notificationsEnabled: false, timezone: 'Europe/Moscow' });
  });
});
