// All data in the HCI prototype is fake. Nothing is sent to a server.

// Approximate location of the CCIS building, MMSU Batac campus.
export const CAMPUS_CENTER = { lat: 18.0587, lng: 120.5452 };

export const DEFAULT_GEOFENCE = {
  shape: 'circle', // 'circle' | 'polygon'
  center: CAMPUS_CENTER,
  radius: 60, // meters
  polygon: [
    { lat: 18.0591, lng: 120.5447 },
    { lat: 18.0591, lng: 120.5457 },
    { lat: 18.0583, lng: 120.5457 },
    { lat: 18.0583, lng: 120.5447 },
  ],
};

export const EVENT = {
  id: 'CCIS-GA-2026',
  name: 'CCIS General Assembly',
  venue: 'CCIS Building, MMSU Batac',
  date: 'Nov 12, 2026',
  time: '8:00 AM – 11:00 AM',
  organizer: 'Computer Society & IT Society',
};

// Demo accounts for the login screen. Student IDs follow the MMSU xx-xxxxxx format.
export const STUDENTS = {
  '23-140015': { id: '23-140015', name: 'Micko Gabriel D. Permison', college: 'CCIS', program: 'BS Computer Science', section: '3A' },
  '22-130045': { id: '22-130045', name: 'Andrea L. Ramos', college: 'CCIS', program: 'BS Information Technology', section: '4B' },
  '24-150210': { id: '24-150210', name: 'Paolo R. Agcaoili', college: 'CCIS', program: 'BS Computer Science', section: '2C' },
};

const rec = (id, name, program, section, time, status, note = '') => ({
  key: `${id}-${time}`,
  studentId: id,
  name,
  program,
  section,
  event: EVENT.name,
  time,
  status, // 'Present' | 'Needs review' | 'Blocked'
  note,
});

export const SEED_RECORDS = [
  rec('22-130045', 'Andrea L. Ramos', 'BSIT', '4B', '7:52 AM', 'Present'),
  rec('23-140122', 'Joshua M. Valdez', 'BSCS', '3A', '7:54 AM', 'Present'),
  rec('23-140188', 'Kristine A. Pascua', 'BSCS', '3B', '7:55 AM', 'Present'),
  rec('24-150210', 'Paolo R. Agcaoili', 'BSCS', '2C', '7:57 AM', 'Needs review', 'ID photo unclear'),
  rec('22-130091', 'Mark Anthony T. Domingo', 'BSIT', '4A', '7:58 AM', 'Blocked', 'Mock location detected'),
  rec('23-140230', 'Leah S. Cabrera', 'BSIT', '3C', '8:01 AM', 'Present'),
  rec('24-150044', 'Ralph D. Galano', 'BSCS', '2A', '8:03 AM', 'Present'),
  rec('22-130133', 'Shaira P. Tolentino', 'BSIT', '4B', '8:04 AM', 'Needs review', 'Name mismatch on ID'),
  rec('23-140301', 'Carlo J. Ventura', 'BSCS', '3A', '8:06 AM', 'Present'),
  rec('24-150099', 'Jessa Mae R. Bumanglag', 'BSIT', '2B', '8:09 AM', 'Blocked', 'Mock location detected'),
];

export const shortProgram = (p) =>
  p.replace('BS Computer Science', 'BSCS').replace('BS Information Technology', 'BSIT');
