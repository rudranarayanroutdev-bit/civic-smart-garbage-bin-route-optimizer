/**
 * Configurable demonstration coordinates for Municipal Depot and 5 Residential Houses.
 * 
 * IMPORTANT: Fictional demonstration coordinates around a smart-city sector.
 * Easily modifiable in System Settings or via this file for college reviews.
 */

export const DEFAULT_LOCATIONS = {
  depot: {
    id: 'depot',
    name: 'Municipal Central Depot',
    type: 'depot',
    lat: 12.9716,
    lon: 77.5946,
    address: 'Central Waste Management Hub, Ring Road',
    // 2D Schematic coordinates for Canvas / Tabletop demonstration
    schematic: { x: 400, y: 350 }
  },
  houses: [
    {
      id: 'house_1',
      name: 'House 1',
      binNumber: 1,
      type: 'house',
      lat: 12.9745,
      lon: 77.5925,
      address: 'Plot 101, Green Valley Avenue',
      schematic: { x: 180, y: 150 }
    },
    {
      id: 'house_2',
      name: 'House 2',
      binNumber: 2,
      type: 'house',
      lat: 12.9762,
      lon: 77.5968,
      address: 'Plot 102, Lake View Road',
      schematic: { x: 400, y: 110 }
    },
    {
      id: 'house_3',
      name: 'House 3',
      binNumber: 3,
      type: 'house',
      lat: 12.9735,
      lon: 77.6005,
      address: 'Plot 103, East Boulevard Sector',
      schematic: { x: 620, y: 160 }
    },
    {
      id: 'house_4',
      name: 'House 4',
      binNumber: 4,
      type: 'house',
      lat: 12.9688,
      lon: 77.5990,
      address: 'Plot 104, Sunrise Residency',
      schematic: { x: 580, y: 320 }
    },
    {
      id: 'house_5',
      name: 'House 5',
      binNumber: 5,
      type: 'house',
      lat: 12.9675,
      lon: 77.5932,
      address: 'Plot 105, South Park Ring',
      schematic: { x: 220, y: 330 }
    }
  ]
};
