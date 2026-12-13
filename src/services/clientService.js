const prisma = require('../db');

async function softDeleteClient(clientId) {
  const client = await prisma.client.findFirst({
    where: { client_id: clientId, deleted_at: null },
  });
  if (!client) throw new Error('Client not found');

  const active = await prisma.gaming_session.count({
    where: { client_id: clientId, ended_at: null },
  });
  if (active > 0) throw new Error('Client has an active session');

  return prisma.client.update({
    where: { client_id: clientId },
    data: { deleted_at: new Date() },
  });
}

module.exports = { softDeleteClient };