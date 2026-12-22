export interface EcuadorProvinceConfig {
  province: string;
  rate: number;
  eta: string;
  cities: string[];
}

export const ECUADOR_PROVINCES: EcuadorProvinceConfig[] = [
  {
    province: "Tungurahua",
    rate: 3.5, // Ambato tiene tarifa especial de $2.50 dentro de la función
    eta: "Entrega estimada: 24 horas",
    cities: [
      "Ambato",
      "Baños de Agua Santa",
      "Pelileo",
      "Píllaro",
      "Cevallos",
      "Patate",
      "Quero",
      "Mocha",
      "Tisaleo",
    ],
  },
  {
    province: "Cotopaxi",
    rate: 4.5,
    eta: "Entrega estimada: 1 a 2 días hábiles",
    cities: ["Latacunga", "Salcedo", "Pujilí", "Saquisilí", "La Maná"],
  },
  {
    province: "Chimborazo",
    rate: 4.5,
    eta: "Entrega estimada: 1 a 2 días hábiles",
    cities: ["Riobamba", "Guano", "Alausí", "Chambo", "Colta"],
  },
  {
    province: "Bolívar",
    rate: 4.5,
    eta: "Entrega estimada: 1 a 2 días hábiles",
    cities: ["Guaranda", "San Miguel", "Chillanes", "Chimbo"],
  },
  {
    province: "Pastaza",
    rate: 4.5,
    eta: "Entrega estimada: 1 a 2 días hábiles",
    cities: ["Puyo", "Mera", "Shell", "Santa Clara"],
  },
  {
    province: "Pichincha",
    rate: 5.5,
    eta: "Entrega estimada: 2 días hábiles",
    cities: ["Quito", "Sangolquí", "Cayambe", "Machachi", "Tabacundo"],
  },
  {
    province: "Imbabura",
    rate: 5.5,
    eta: "Entrega estimada: 2 a 3 días hábiles",
    cities: ["Ibarra", "Otavalo", "Cotacachi", "Atuntaqui"],
  },
  {
    province: "Carchi",
    rate: 5.5,
    eta: "Entrega estimada: 2 a 3 días hábiles",
    cities: ["Tulcán", "San Gabriel", "Montúfar"],
  },
  {
    province: "Santo Domingo de los Tsáchilas",
    rate: 5.5,
    eta: "Entrega estimada: 2 días hábiles",
    cities: ["Santo Domingo", "La Concordia"],
  },
  {
    province: "Napo",
    rate: 5.5,
    eta: "Entrega estimada: 2 a 3 días hábiles",
    cities: ["Tena", "Archidona", "El Chaco"],
  },
  {
    province: "Guayas",
    rate: 6.5,
    eta: "Entrega estimada: 2 a 4 días hábiles",
    cities: ["Guayaquil", "Durán", "Samborondón", "Daule", "Milagro", "Playas"],
  },
  {
    province: "Manabí",
    rate: 6.5,
    eta: "Entrega estimada: 2 a 4 días hábiles",
    cities: ["Manta", "Portoviejo", "Chone", "Bahía de Caráquez", "Montecristi"],
  },
  {
    province: "Azuay",
    rate: 6.5,
    eta: "Entrega estimada: 2 a 4 días hábiles",
    cities: ["Cuenca", "Gualaceo", "Paute", "Girón"],
  },
  {
    province: "Loja",
    rate: 6.5,
    eta: "Entrega estimada: 3 a 4 días hábiles",
    cities: ["Loja", "Catamayo", "Macará", "Saraguro"],
  },
  {
    province: "El Oro",
    rate: 6.5,
    eta: "Entrega estimada: 3 a 4 días hábiles",
    cities: ["Machala", "Pasaje", "Santa Rosa", "Huaquillas"],
  },
  {
    province: "Los Ríos",
    rate: 6.5,
    eta: "Entrega estimada: 2 a 3 días hábiles",
    cities: ["Babahoyo", "Quevedo", "Vinces", "Ventanas"],
  },
  {
    province: "Esmeraldas",
    rate: 6.5,
    eta: "Entrega estimada: 3 a 4 días hábiles",
    cities: ["Esmeraldas", "Atacames", "Quinindé", "San Lorenzo"],
  },
  {
    province: "Santa Elena",
    rate: 6.5,
    eta: "Entrega estimada: 3 a 4 días hábiles",
    cities: ["Salinas", "Santa Elena", "La Libertad"],
  },
  {
    province: "Cañar",
    rate: 6.5,
    eta: "Entrega estimada: 2 a 3 días hábiles",
    cities: ["Azogues", "La Troncal", "Cañar"],
  },
  {
    province: "Morona Santiago",
    rate: 7.5,
    eta: "Entrega estimada: 3 a 5 días hábiles",
    cities: ["Macas", "Gualaquiza", "Sucúa"],
  },
  {
    province: "Zamora Chinchipe",
    rate: 7.5,
    eta: "Entrega estimada: 3 a 5 días hábiles",
    cities: ["Zamora", "Yantzaza", "Zumba"],
  },
  {
    province: "Orellana",
    rate: 7.5,
    eta: "Entrega estimada: 3 a 5 días hábiles",
    cities: ["Puerto Francisco de Orellana (Coca)", "La Joya de los Sachas"],
  },
  {
    province: "Sucumbíos",
    rate: 7.5,
    eta: "Entrega estimada: 3 a 5 días hábiles",
    cities: ["Nueva Loja (Lago Agrio)", "Shushufindi"],
  },
  {
    province: "Galápagos",
    rate: 12.0,
    eta: "Entrega estimada: 5 a 7 días hábiles (aéreo)",
    cities: ["Puerto Ayora", "Puerto Baquerizo Moreno", "Puerto Villamil"],
  },
];

export const AMBATO_LOCAL_RATE = 2.5;

export function isEcuadorCountry(country?: string | null): boolean {
  if (!country) return false;
  const normalized = country.trim().toLowerCase();
  return (
    normalized === "ecuador" ||
    normalized === "ec" ||
    normalized === "república del ecuador" ||
    normalized === "republica del ecuador"
  );
}

export function isAmbatoCity(city?: string | null): boolean {
  if (!city) return false;
  return city.trim().toLowerCase().includes("ambato");
}

export function findProvinceByCity(city?: string | null): string {
  if (!city) return "Tungurahua";
  const normalized = city.trim().toLowerCase();
  for (const p of ECUADOR_PROVINCES) {
    if (p.cities.some((c) => c.toLowerCase() === normalized)) {
      return p.province;
    }
  }
  return "Tungurahua";
}

export interface ShippingCalculation {
  allowed: boolean;
  province: string;
  city: string;
  cost: number;
  label: string;
  eta: string;
  error?: string;
}

export function calculateShippingCost(
  country?: string | null,
  province?: string | null,
  city?: string | null
): ShippingCalculation {
  if (!isEcuadorCountry(country)) {
    return {
      allowed: false,
      province: province ?? "",
      city: city ?? "",
      cost: 0,
      label: "Fuera de cobertura",
      eta: "-",
      error: "Por el momento solo realizamos envíos dentro de Ecuador.",
    };
  }

  const resolvedCity = city?.trim() || "Ambato";
  if (isAmbatoCity(resolvedCity)) {
    return {
      allowed: true,
      province: "Tungurahua",
      city: "Ambato",
      cost: AMBATO_LOCAL_RATE,
      label: "Envío local (Ambato)",
      eta: "Entrega estimada: 24 horas",
    };
  }

  const matched =
    ECUADOR_PROVINCES.find(
      (p) => p.province.toLowerCase() === (province ?? "").trim().toLowerCase()
    ) ??
    ECUADOR_PROVINCES.find((p) =>
      p.cities.some((c) => c.toLowerCase() === resolvedCity.toLowerCase())
    );

  if (matched) {
    return {
      allowed: true,
      province: matched.province,
      city: resolvedCity,
      cost: matched.rate,
      label: `Envío a ${matched.province}`,
      eta: matched.eta,
    };
  }

  return {
    allowed: true,
    province: province?.trim() || "Ecuador",
    city: resolvedCity,
    cost: 6.5,
    label: "Envío nacional (Ecuador)",
    eta: "Entrega estimada: 2 a 4 días hábiles",
  };
}
