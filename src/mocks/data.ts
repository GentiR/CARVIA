import type { Car, Branch, Pricing, Catalog, Fleet } from '../types'
import { period } from '../lib/rental'
function vehicle(
  n: number,
  brand: string,
  model: string,
  type: string,
  color: string,
  rate: number,
  hp: number,
  engine: string,
  fuel = 'Petrol',
  seats = 5,
): Car {
  const features = [
    'LED headlights',
    'Navigation (GPS)',
    'Bluetooth',
    'Parking sensors',
    'Rear camera',
    'Premium sound',
  ]
  return {
    id: String(n),
    brand,
    model,
    type,
    color,
    rate,
    hp,
    engine,
    fuel,
    seats,
    features,
    doors: seats === 4 ? 2 : 4,
    bags: type === 'SUV' || type === 'Van' ? 5 : seats === 4 ? 2 : 3,
    year: n % 3 === 0 ? 2025 : 2024,
    unit: 'day',
    transmission: [8, 9].includes(n) ? 'Manual' : 'Automatic',
    images: [0, 1, 2].map((i) => import.meta.env.BASE_URL + 'images/' + n + '-' + i + '.webp'),
    isNew: n === 1 || n === 7,
    blocked: n === 10 ? 'Under Maintenance' : n === 12 ? 'Unavailable' : undefined,
    description:
      'The ' +
      brand +
      ' ' +
      model +
      ' pairs a ' +
      hp +
      ' hp ' +
      engine +
      ' powertrain with ' +
      (type === 'SUV'
        ? 'a high driving position and generous luggage space'
        : type === 'Coupe'
          ? 'responsive handling and a low, sculpted profile'
          : 'a comfortable cabin for ' + seats) +
      '. Built-in navigation and parking sensors make it easy to explore the city.',
  }
}
export const cars = [
  vehicle(1, 'BMW', 'M4 Competition', 'Coupe', 'Blue', 129, 510, '3.0L twin-turbo', 'Petrol', 4),
  vehicle(2, 'Mercedes', 'C-Class', 'Sedan', 'White', 95, 255, '2.0L turbo'),
  vehicle(3, 'Audi', 'Q5', 'SUV', 'White', 110, 261, '2.0L turbo', 'Diesel'),
  vehicle(4, 'Alfa Romeo', 'Giulia', 'Sedan', 'Red', 89, 280, '2.0L turbo'),
  vehicle(5, 'Range Rover', 'Sport', 'SUV', 'Black', 249, 395, '3.0L turbo', 'Hybrid'),
  vehicle(6, 'Porsche', '911 Carrera', 'Coupe', 'Yellow', 299, 379, '3.0L flat-six', 'Petrol', 4),
  vehicle(7, 'Tesla', 'Model 3', 'Sedan', 'Silver', 99, 283, 'electric', 'Electric'),
  vehicle(8, 'MINI', 'Cooper', 'Hatchback', 'Green', 65, 134, '1.5L turbo', 'Petrol', 4),
  vehicle(9, 'Volkswagen', 'Golf', 'Hatchback', 'Blue', 59, 147, '1.5L turbo'),
  vehicle(10, 'Lamborghini', 'Urus', 'SUV', 'Orange', 500, 641, '4.0L twin-turbo'),
  vehicle(11, 'Mercedes', 'V-Class', 'Van', 'Gray', 165, 190, '2.0L turbo', 'Diesel', 8),
  vehicle(12, 'Toyota', 'Corolla', 'Sedan', 'White', 50, 138, '1.8L', 'Hybrid'),
]
const values = <K extends keyof Car>(key: K) => [...new Set(cars.map((c) => c[key]))]
export const catalog: Catalog = {
  brands: Object.fromEntries(
    values('brand')
      .sort()
      .map((b) => [b, cars.filter((c) => c.brand === b).map((c) => c.model)]),
  ),
  types: values('type'),
  fuels: values('fuel'),
  transmissions: values('transmission'),
  colors: values('color'),
  units: values('unit'),
  seats: values('seats').sort(),
  city: 'New York, US',
  email: 'support@carvia.example',
  phone: '+1 212 555 0132',
}
export const blocked: Fleet = Object.fromEntries(
  cars.map((c, i) => [c.id, i === 1 ? [period(-1, 2), period(12, 15)] : [period(7 + i, 10 + i)]]),
)
export const pricing: Pricing = {
  services: [
    {
      id: 'green',
      name: 'Green Card',
      description: 'Kartoni i gjelbÃ«r Â· International insurance coverage',
      price: 25,
      excludes: [],
    },
    {
      id: 'europe',
      name: 'European Card',
      description: 'Kartoni europian Â· Extended coverage across Europe',
      price: 40,
      excludes: [],
    },
  ],
  fees: [],
  methods: [
    {
      id: 'card',
      name: 'Credit / Debit Card',
      enabled: false,
      instructions: 'Card payments require a connected payment provider.',
    },
    {
      id: 'cash',
      name: 'Cash on Pickup',
      enabled: true,
      instructions: 'Pay the full amount when you collect your vehicle.',
    },
    {
      id: 'bank',
      name: 'Bank Transfer',
      enabled: true,
      instructions:
        'Payment remains pending until the transfer is verified. Demo only. Do not send funds.',
    },
  ],
}
function branch(
  id: string,
  name: string,
  address: string,
  lat: number,
  lng: number,
  hours = '8:00 AM â€“ 8:00 PM',
): Branch {
  return { id, name, address, lat, lng, hours, photo: import.meta.env.BASE_URL + 'images/office' + id + '.webp' }
}
export const branches = [
  branch('0', 'Main Branch', '350 Fifth Ave, New York, NY', 40.7484, -73.9857),
  branch('1', 'Airport Office', 'JFK Airport, Queens, NY', 40.6446, -73.7797, '6:00 AM â€“ 11:00 PM'),
  branch('2', 'Brooklyn Office', '55 Water St, Brooklyn, NY', 40.7033, -73.992),
  branch('3', 'Queens Office', '27-01 Queens Plaza N, Queens, NY', 40.7501, -73.9399),
]

