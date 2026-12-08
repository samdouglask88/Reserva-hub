import { z } from 'zod';

export const uuid = z.uuid();
const dateTime = z.iso
  .datetime({ offset: true })
  .refine(
    (value) =>
      /\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(value),
    {
      message: 'Use seconds and at most three fractional digits',
    },
  )
  .pipe(z.coerce.date());

const periodFields = { startsAt: dateTime, endsAt: dateTime };
const ordered = ({ startsAt, endsAt }: { startsAt: Date; endsAt: Date }) =>
  endsAt > startsAt;
const periodError = { path: ['endsAt'], message: 'End must be after start' };

export const periodSchema = z
  .strictObject(periodFields)
  .refine(ordered, periodError);
export const bookingSchema = z
  .strictObject({ resourceId: uuid, ...periodFields })
  .refine(ordered, periodError);
export type Period = z.output<typeof periodSchema>;
export type Booking = z.output<typeof bookingSchema>;
