import type { FastifyInstance } from 'fastify';
import { cancelBookingByAdmin } from '../cancelBookingByAdmin.ts';
import { SESSION_COOKIE } from '../constant.ts';
import { isId } from '../helpers.ts';
import { findSessionPlayerId, unauthorized } from '../session.ts';
import type { ApiError } from '../types.ts';

export const adminRoutes = async (app: FastifyInstance) => {
  app.delete<{ Params: { id: string } }>('/admin/bookings/:id', async (request, reply) => {
    const adminId = await findSessionPlayerId(request.cookies[SESSION_COOKIE]);

    if (!adminId) {
      return reply.code(401).send(unauthorized);
    }

    const id = Number(request.params.id);
    const result = isId(id) ? await cancelBookingByAdmin(id, adminId) : 'NOT_FOUND';

    if (result === 'NOT_FOUND') {
      const error: ApiError = { code: 'BOOKING_NOT_FOUND', message: 'Booking not found' };
      return reply.code(404).send(error);
    }

    if (result === 'STARTED') {
      const error: ApiError = { code: 'BOOKING_STARTED', message: 'Booking has already started' };
      return reply.code(409).send(error);
    }

    if (result === 'LIMIT_REACHED') {
      const error: ApiError = {
        code: 'LATE_CANCELLATION_USED',
        message: 'This player has already used a late cancellation in this club',
      };
      return reply.code(409).send(error);
    }

    return reply.code(204).send();
  });
};
