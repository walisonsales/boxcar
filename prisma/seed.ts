import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/lib/password";

const prisma = new PrismaClient();

async function main() {
  const services = [
    {
      name: "Lavagem Detalhada",
      slug: "lavagem-detalhada",
      description:
        "Lavagem técnica completa externa e interna, com acabamento impecável e atenção a cada detalhe do veículo.",
      priceCents: 12000,
      durationMinutes: 90,
      image: "/services/lavagem.svg",
      featured: true,
      sort: 1,
    },
    {
      name: "Lavagem de Motor",
      slug: "lavagem-de-motor",
      description:
        "Higienização segura do compartimento do motor, removendo sujeira e resíduos sem danificar componentes.",
      priceCents: 8000,
      durationMinutes: 90,
      image: "/services/motor.svg",
      featured: false,
      sort: 2,
    },
    {
      name: "Lavagem de Chassi",
      slug: "lavagem-de-chassi",
      description:
        "Limpeza profunda do chassi e suspensão, prevenindo ferrugem e mantendo a estrutura do veículo preservada.",
      priceCents: 7000,
      durationMinutes: 90,
      image: "/services/chassi.svg",
      featured: false,
      sort: 3,
    },
    {
      name: "Polimento de Faróis",
      slug: "polimento-de-farois",
      description:
        "Restauração da transparência dos faróis, removendo amarelamento e riscos para melhor iluminação e visual.",
      priceCents: 30000,
      durationMinutes: 90,
      image: "/services/farol.svg",
      featured: false,
      sort: 4,
    },
    {
      name: "Higienização Interna",
      slug: "higienizacao-interna",
      description:
        "Limpeza profunda de bancos, carpetes, teto e painel. Elimina odores e bactérias, deixando o interior renovado.",
      priceCents: 35000,
      durationMinutes: 180,
      image: "/services/higienizacao.svg",
      featured: false,
      sort: 5,
    },
    {
      name: "Polimento e Espelhamento",
      slug: "polimento-e-espelhamento",
      description:
        "Correção de pintura com polimento técnico em etapas, removendo riscos e devolvendo o brilho de fábrica.",
      priceCents: 75000,
      durationMinutes: 240,
      image: "/services/polimento.svg",
      featured: true,
      sort: 6,
    },
    {
      name: "Vitrificação de Pintura",
      slug: "vitrificacao-de-pintura",
      description:
        "Revestimento cerâmico de longa duração que protege a pintura contra riscos, raios UV e sujeiras. Serviço de dia inteiro.",
      priceCents: 140000,
      durationMinutes: 360,
      image: "/services/vitrificacao.svg",
      featured: true,
      sort: 7,
    },
    {
      name: "PPF — Película Protetora",
      slug: "ppf-pelicula-protetora",
      description:
        "Aplicação de película de proteção de pintura com alto poder de absorção de impactos. Serviço de dia inteiro.",
      priceCents: 450000,
      durationMinutes: 480,
      image: "/services/ppf.svg",
      featured: true,
      sort: 8,
    },
    {
      name: "Restauração Completa",
      slug: "restauracao-completa",
      description:
        "Recuperação total do visual do veículo: correção de pintura, acabamentos e detalhes. Serviço de dia inteiro.",
      priceCents: 90000,
      durationMinutes: 360,
      image: "/services/restauracao.svg",
      featured: false,
      sort: 9,
    },
  ];

  for (const s of services) {
    await prisma.service.upsert({
      where: { slug: s.slug },
      update: s,
      create: s,
    });
  }

  const vehicleTypes = [
    "Sedan / Hatch",
    "Caminhonete",
    "SUV Compacto",
    "SUV Grande (7 lugares)",
    "Pickup",
    "Van",
    "Esportivo",
    "Outro",
  ];

  for (let i = 0; i < vehicleTypes.length; i++) {
    await prisma.vehicleType.upsert({
      where: { name: vehicleTypes[i] },
      update: { sort: i + 1, active: true },
      create: { name: vehicleTypes[i], sort: i + 1, active: true },
    });
  }

  for (let d = 0; d < 7; d++) {
    const enabled = d !== 0; // domingo fechado
    await prisma.workingDay.upsert({
      where: { dayOfWeek: d },
      update: { enabled, enabledSlots: "07:00,08:30,10:00,13:00,14:30,16:00" },
      create: {
        dayOfWeek: d,
        enabled,
        morningStart: "07:00",
        morningEnd: "11:30",
        afternoonStart: "13:00",
        afternoonEnd: "18:00",
        startIncrementMinutes: 90,
        fullDayMinutes: 270,
        enabledSlots: "07:00,08:30,10:00,13:00,14:30,16:00",
      },
    });
  }

  await prisma.siteConfig.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1 },
  });

  const superUsername =
    process.env.SUPERADMIN_USERNAME || "superadmin";
  const superPassword =
    process.env.SUPERADMIN_PASSWORD || "boxcar2026";
  const existingSuper = await prisma.adminUser.findUnique({
    where: { username: superUsername },
  });
  if (existingSuper) {
    if (process.env.SUPERADMIN_PASSWORD) {
      await prisma.adminUser.update({
        where: { id: existingSuper.id },
        data: { passwordHash: hashPassword(superPassword), role: "superadmin", active: true },
      });
    }
  } else {
    await prisma.adminUser.create({
      data: {
        username: superUsername,
        name: "Super Admin",
        passwordHash: hashPassword(superPassword),
        role: "superadmin",
      },
    });
  }

  console.log("Seed concluído: serviços, horários, configuração e superadmin criados.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
