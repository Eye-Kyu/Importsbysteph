// Plain module (no 'server-only') so the seed script can import it too.
export type DeliveryOption = { id: string; title: string; sub: string; fee: number }

/** Zones and fees from the delivery sheet. Edit, add or remove them in Admin › Settings. */
export const DEFAULT_DELIVERY: DeliveryOption[] = [
  { id: 'pickup', title: 'Imports by Steph pick-up point', sub: 'Collect for free — see the address under Visit us', fee: 0 },
  { id: 'zone-a', title: 'Zone A: Within CBD', sub: 'Nairobi CBD', fee: 150 },
  { id: 'mtaani', title: 'Pick Up Mtaani agent drop-off', sub: 'Type your location and preferred agent in the address box', fee: 220 },
  { id: 'super-metro', title: 'Super Metro', sub: 'Thika, Kikuyu, Ruiru, Juja, Ngong, Kitengela etc.', fee: 250 },
  { id: 'zone-b', title: 'Zone B', sub: 'Upperhill, Valley Road, Community, Hurlingham, Nairobi Hospital, Pangani, Ngara, KNH, Ojijo Road etc.', fee: 300 },
  { id: 'zone-c', title: 'Zone C', sub: 'Riverside, Westlands, ABC, Kilimani, Kileleshwa, Westgate, General Mathenge, Parklands, MP-Shah, Aga Khan, Oshwal etc.', fee: 350 },
  { id: 'zone-e', title: 'Zone E', sub: 'South B/C, Mbagathi, Madaraka, Nairobi West, Lang’ata, Carnivore, Bellevue, NextGen Mall, Panari, Imara etc.', fee: 350 },
  { id: 'zone-j', title: 'Zone J', sub: 'Roasters, Mountain Mall, Garden City, TRM, Lumumba Drive, USIU, Ngumba etc.', fee: 350 },
  { id: 'zone-d', title: 'Zone D', sub: 'Kangemi, Loresho, Mountain View, Spring Valley, Lower Kabete, Industrial Area', fee: 400 },
  { id: 'countrywide', title: 'Countrywide courier', sub: '1–3 days to your town’s courier office', fee: 400 },
]

