import { prisma } from "@/lib/db";
import { availableSlots, todayLocal } from "@/lib/schedule";
import { buildWhatsAppLink, normalizePhone, formatBRL } from "@/lib/format";
import { getSiteConfig } from "@/lib/site";
import { sendWhatsAppMessage } from "@/lib/whatsapp";

export async function POST(request: Request) {
  let body: {
    serviceIds?: string[];
    date?: string;
    startTime?: string;
    clientName?: string;
    clientPhone?: string;
    delivery?: string;
    vehicleType?: string;
    address?: string;
    notes?: string;
    referrerPhone?: string;
  };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "JSON inválido" }, { status: 400 });
  }

  const { serviceIds, date, startTime, clientName, clientPhone } = body;

  if (
    !serviceIds ||
    !Array.isArray(serviceIds) ||
    serviceIds.length === 0 ||
    !date ||
    !startTime ||
    !clientPhone?.trim()
  ) {
    return Response.json(
      { error: "Preencha todos os campos obrigatórios" },
      { status: 400 },
    );
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(startTime)) {
    return Response.json({ error: "Data ou horário inválidos" }, { status: 400 });
  }

  if (date < todayLocal()) {
    return Response.json({ error: "Data no passado" }, { status: 400 });
  }

  const phoneDigits = normalizePhone(clientPhone);
  if (phoneDigits.length < 10) {
    return Response.json(
      { error: "Telefone inválido. Informe DDD + número." },
      { status: 400 },
    );
  }

  const services = await prisma.service.findMany({
    where: { id: { in: serviceIds }, active: true },
  });
  if (services.length !== serviceIds.length) {
    return Response.json(
      { error: "Um ou mais serviços não encontrados" },
      { status: 404 },
    );
  }

  const totalMinutes = services.reduce(
    (acc, s) => acc + s.durationMinutes,
    0,
  );

  const slots = await availableSlots(totalMinutes, date);
  const slot = slots.find((s) => s.start === startTime);
  if (!slot) {
    return Response.json(
      { error: "Horário não está mais disponível. Escolha outro." },
      { status: 409 },
    );
  }

  const booking = await prisma.booking.create({
    data: {
      date,
      startTime: slot.start,
      endTime: slot.end,
      clientName: clientName?.trim() || "Cliente",
      clientPhone: phoneDigits,
      vehicle: body.vehicleType?.trim() || null,
      address: body.address?.trim() || null,
      delivery: body.delivery === "leva-e-traz" ? "leva-e-traz" : "presencial",
      notes: body.notes?.trim() || null,
      status: "pending",
      items: {
        create: services.map((s) => ({
          serviceId: s.id,
          name: s.name,
          priceCents: s.priceCents,
          durationMinutes: s.durationMinutes,
        })),
      },
    },
    include: { items: true },
  });

  const config = await getSiteConfig();
  const serviceList = booking.items
    .map((i) => `• ${i.name} — ${formatBRL(i.priceCents)}`)
    .join("\n");
  const message = [
    `Olá, ${config.businessName}! 👋`,
    `Acabei de agendar um horário no site:`,
    ``,
    `🚗 Serviços:`,
    serviceList,
    ``,
    `⏱️ Duração total: ${totalMinutes} min`,
    `📅 Data: ${date}`,
    `⏰ Horário: ${slot.start} às ${slot.end}`,
    ...(booking.vehicle ? [`🚙 Veículo: ${booking.vehicle}`] : []),
    ...(booking.delivery === "leva-e-traz"
      ? [`🚚 Forma: Leva e Traz (retirada e entrega do veículo)`]
      : []),
    ...(booking.address ? [`📍 Endereço: ${booking.address}`] : []),
    `👤 Nome: ${booking.clientName}`,
    ...(booking.notes ? [`💬 Mensagem: ${booking.notes}`] : []),
    ``,
    `Pode confirmar por aqui?`,
  ].join("\n");

  const waLink = buildWhatsAppLink(config.whatsapp, message);

  const totalValue = formatBRL(
    booking.items.reduce((a, i) => a + i.priceCents, 0),
  );

  // Registra a indicação (se o programa estiver ativo e o código for válido).
  const referrer = body.referrerPhone?.trim()
    ? normalizePhone(body.referrerPhone)
    : "";
  if (config.referralEnabled && referrer && referrer !== phoneDigits) {
    const exists = await prisma.referral.findUnique({
      where: {
        referrerPhone_clientPhone: {
          referrerPhone: referrer,
          clientPhone: phoneDigits,
        },
      },
    });
    if (!exists) {
      await prisma.referral.create({
        data: {
          referrerPhone: referrer,
          clientPhone: phoneDigits,
          bookingId: booking.id,
          status: "pending",
        },
      });
    }
  }

  // Avisa o admin no WhatsApp quando uma credencial de envio estiver configurada.
  if (config.whatsappApiToken && config.whatsappApiPhone) {
    const notifyText = [
      `🚗 NOVA RESERVA — ${config.businessName}`,
      ``,
      `👤 ${booking.clientName} · ${phoneDigits}`,
      `📅 ${date} · ${slot.start} às ${slot.end}`,
      `🛠️ ${booking.items.map((i) => i.name).join(", ")}`,
      `💰 ${totalValue}`,
      ...(booking.delivery === "leva-e-traz"
        ? [`🚚 Leva e Traz` + (booking.address ? ` (${booking.address})` : "")]
        : booking.address
          ? [`📍 ${booking.address}`]
          : []),
      ...(booking.notes ? [`💬 ${booking.notes}`] : []),
    ].join("\n");
    await sendWhatsAppMessage({
      accessToken: config.whatsappApiToken,
      phoneNumberId: config.whatsappApiPhone,
      to: config.whatsapp,
      text: notifyText,
    });
  }

  return Response.json({ booking, waLink }, { status: 201 });
}
