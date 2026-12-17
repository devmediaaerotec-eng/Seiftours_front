import {
  LayoutDashboard, CalendarCheck, Plane, Route, Tag, MapPin, Building2,
  Radar, Bus, UserRound, Compass, BellRing, Users, Settings, Inbox, Ticket, Landmark, MessageSquare, PlaneTakeoff, Hotel, Fuel, Layers, Truck,
} from 'lucide-react';

export const NAV = [
  { section: null, items: [
    { label: 'Tableau de bord', to: '/', icon: LayoutDashboard, end: true },
  ]},
  { section: 'Ventes', items: [
    { label: 'Recherche hôtels', to: '/hotel-search', icon: Hotel, perm: 'bookings.read' },
    { label: 'Réservations hôtels', to: '/bookings', icon: CalendarCheck, perm: 'bookings.read' },
    { label: 'Demandes de vols', to: '/flight-requests', icon: PlaneTakeoff, perm: 'bookings.read' },
    { label: 'Réservations voyages', to: '/trip-requests', icon: Ticket, perm: 'bookings.read' },
  ]},
  { section: 'Clients', items: [
    { label: 'Messages des clients', to: '/contact', icon: MessageSquare, perm: 'contacts.read' },
  ]},
  { section: 'Catalogue', items: [
    { label: 'Voyages organisés', to: '/trips', icon: Plane, perm: 'trips.manage' },
    { label: 'Circuits', to: '/circuits', icon: Route, perm: 'trips.manage' },
    { label: 'Bons plans', to: '/deals', icon: Tag, perm: 'deals.manage' },
    { label: 'Destinations', to: '/destinations', icon: MapPin, perm: 'destinations.manage' },
    { label: 'Régions de circuits', to: '/regions', icon: Compass, perm: 'destinations.manage' },
  ]},
   
  { section: 'Flotte', items: [
    { label: 'Clients', to: '/clients', icon: Building2, perm: 'fleet.read' },
    { label: 'Suivi en direct', to: '/fleet/live', icon: Radar, perm: 'fleet.track' },
    { label: 'Missions', to: '/fleet/missions', icon: Route, perm: 'fleet.read' },
    { label: 'Demandes de location', to: '/fleet/transport', icon: Inbox, perm: ['fleet.read', 'bookings.read'] },
    { label: 'Bus', to: '/fleet/buses', icon: Bus, perm: 'fleet.read' },
    { label: 'Chauffeurs', to: '/fleet/drivers', icon: UserRound, perm: 'fleet.read' },
    { label: 'Alertes', to: '/fleet/alerts', icon: BellRing, perm: 'alerts.read' },
    // Pages de Facturation, ouvertes sans nouvelle connexion (le serveur vérifie le même rôle)
    { label: 'Carburant', to: '/facturation/fuel', icon: Fuel, role: 'fleet_manager' },
    { label: 'Stock des pièces', to: '/facturation/stock', icon: Layers, role: 'fleet_manager' },
    { label: 'Fournisseurs', to: '/facturation/suppliers', icon: Truck, role: 'fleet_manager' },
  ]},
  { section: 'Administration', items: [
    { label: 'Personnel', to: '/staff', icon: Users, perm: 'staff.manage' },
    { label: 'Réglages', to: '/settings', icon: Settings, perm: 'settings.manage' },
  ]},
];