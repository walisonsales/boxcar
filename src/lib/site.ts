import { prisma } from "./db";

export const SITE_DEFAULTS = {
  businessName: "Box Car",
  whatsapp: "",
  instagram: "https://www.instagram.com/boxcar.ac/",
  phone: "",
  address: "Rua W5, nº 61 - Conjunto Tucumã, Rio Branco - AC, 69917-400",
  hoursNote: "Segunda a Sábado • 07h às 18h",
  heroTitle: "Estética automotiva premium",
  heroSubtitle:
    "Cuidado profissional para o seu veículo em Rio Branco - AC.",
  aboutTitle: "O cuidado que o seu carro merece",
  aboutText:
    "A Box Car é especializada em estética automotiva em Rio Branco - AC. Atendimento agendado, produto de qualidade e acabamento impecável em cada detalhe.",
  pixKey: "",
  referralEnabled: false,
  whatsappApiToken: "",
  whatsappApiPhone: "",
  pixWebhookSecret: "",
} as const;

export type SiteConfigData = {
  businessName: string;
  whatsapp: string;
  instagram: string;
  phone: string;
  address: string;
  hoursNote: string;
  heroTitle: string;
  heroSubtitle: string;
  aboutTitle: string;
  aboutText: string;
  pixKey: string;
  referralEnabled: boolean;
  whatsappApiToken: string;
  whatsappApiPhone: string;
  pixWebhookSecret: string;
};

export async function getSiteConfig(): Promise<SiteConfigData> {
  const cfg = await prisma.siteConfig.findUnique({ where: { id: 1 } });
  return {
    businessName: cfg?.businessName ?? SITE_DEFAULTS.businessName,
    whatsapp: cfg?.whatsapp ?? SITE_DEFAULTS.whatsapp,
    instagram: cfg?.instagram ?? SITE_DEFAULTS.instagram,
    phone: cfg?.phone ?? SITE_DEFAULTS.phone,
    address: cfg?.address ?? SITE_DEFAULTS.address,
    hoursNote: cfg?.hoursNote ?? SITE_DEFAULTS.hoursNote,
    heroTitle: cfg?.heroTitle ?? SITE_DEFAULTS.heroTitle,
    heroSubtitle: cfg?.heroSubtitle ?? SITE_DEFAULTS.heroSubtitle,
    aboutTitle: cfg?.aboutTitle ?? SITE_DEFAULTS.aboutTitle,
    aboutText: cfg?.aboutText ?? SITE_DEFAULTS.aboutText,
    pixKey: cfg?.pixKey ?? SITE_DEFAULTS.pixKey,
    referralEnabled: cfg?.referralEnabled ?? false,
    whatsappApiToken: cfg?.whatsappApiToken ?? "",
    whatsappApiPhone: cfg?.whatsappApiPhone ?? "",
    pixWebhookSecret: cfg?.pixWebhookSecret ?? "",
  };
}
