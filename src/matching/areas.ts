// Bengaluru areas, grouped so that someone new to the city can choose by office.
// Don't rename an area once real answers are saved: the name is what's stored.
export const anyArea = 'Any area';

export type Group = { title?: string; note?: string; options: string[] };

export const areaGroups: Group[] = [
  { options: [anyArea] },
  {
    title: 'Koramangala and HSR side',
    note: 'Many startups, cafes and young professionals',
    options: ['Koramangala', 'HSR Layout', 'BTM Layout', 'Bommanahalli'],
  },
  {
    title: 'Outer Ring Road and Sarjapur Road',
    note: 'Close to big tech parks such as Ecospace and Embassy Tech Village',
    options: ['Bellandur', 'Kadubeesanahalli', 'Marathahalli', 'Sarjapur Road', 'Haralur Road', 'Kasavanahalli'],
  },
  {
    title: 'Whitefield side',
    note: 'Far east of the city, near ITPL and other tech parks',
    options: ['Whitefield', 'Brookefield', 'Kundalahalli', 'Mahadevapura', 'Hoodi', 'KR Puram'],
  },
  {
    title: 'Indiranagar and central',
    note: 'Lively and well connected, near Embassy GolfLinks and Bagmane Tech Park',
    options: ['Indiranagar', 'Domlur', 'CV Raman Nagar', 'Ulsoor', 'MG Road', 'Richmond Town'],
  },
  {
    title: 'South',
    note: 'Older, mostly residential neighbourhoods',
    options: ['Jayanagar', 'JP Nagar', 'Banashankari', 'Basavanagudi', 'Bannerghatta Road'],
  },
  {
    title: 'Electronic City side',
    note: 'Far south, near the Infosys and Wipro campuses',
    options: ['Electronic City', 'Bommasandra', 'Hosa Road', 'Begur'],
  },
  {
    title: 'North',
    note: 'Near Manyata Tech Park and on the airport side',
    options: ['Hebbal', 'Nagavara', 'Thanisandra', 'Hennur', 'Kalyan Nagar', 'Yelahanka'],
  },
  {
    title: 'West',
    note: 'Established neighbourhoods on the other side of the city from most tech parks',
    options: ['Malleshwaram', 'Rajajinagar', 'Yeshwanthpur', 'Vijayanagar', 'RR Nagar', 'Kengeri'],
  },
];
