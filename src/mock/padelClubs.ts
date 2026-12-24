import type { PadelClub } from '../types.ts';

export const clubs: PadelClub[] = [
  {
    id: 1,
    name: 'Padel Karaganda',
    city: 'Караганда',
    address: 'ул. Примерная, 10',
    logo: 'https://placehold.co/200x200?text=PK',
    contacts: [
      { type: 'phone', value: '+7 700 000 00 01' },
      { type: 'instagram', value: '@padel_karaganda_example' },
    ],
  },
  {
    id: 2,
    name: 'Smash Padel Club',
    city: 'Алматы',
    address: 'ул. Примерная, 25',
    logo: 'https://placehold.co/200x200?text=SPC',
    contacts: [
      { type: 'phone', value: '+7 700 000 00 02' },
      { type: 'whatsapp', value: '+7 700 000 00 02' },
      { type: 'email', value: 'smash@example.com' },
    ],
  },
  {
    id: 3,
    name: 'Astana Padel Arena',
    city: 'Астана',
    address: 'пр. Примерный, 5',
    logo: 'https://placehold.co/200x200?text=APA',
    contacts: [
      { type: 'phone', value: '+7 700 000 00 03' },
      { type: 'email', value: 'arena@example.com' },
    ],
  },
  {
    id: 4,
    name: 'Bandeja Club',
    city: 'Алматы',
    address: 'ул. Примерная, 48',
    logo: 'https://placehold.co/200x200?text=BC',
    contacts: [{ type: 'phone', value: '+7 700 000 00 04' }],
  },
  {
    id: 5,
    name: 'Vibora Padel',
    city: 'Шымкент',
    address: 'ул. Примерная, 7',
    logo: 'https://placehold.co/200x200?text=VP',
    contacts: [{ type: 'phone', value: '+7 700 000 00 05' }],
  },
];
