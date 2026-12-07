import {
  Boxes,
  ClipboardList,
  FileText,
  Gauge,
  Heart,
  History,
  LayoutDashboard,
  MapPin,
  Package,
  Route,
  Settings,
  ShieldCheck,
  Tags,
  Truck,
  UserRound,
  Users,
  Warehouse,
  Wrench,
  Coins,
  Radio,
  TriangleAlert,
  FileBarChart,
  Navigation,
  Camera,
  Map as MapIcon,
  Inbox,
  Combine,
  BookUser,
  Container,
  SlidersHorizontal,
  Calculator,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { Role } from "@/types";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}
export interface NavGroup {
  label?: string;
  items: NavItem[];
  /** Folds away behind its label; the sidebar also gets a page search. */
  collapsible?: boolean;
}

export const NAV: Record<Role, NavGroup[]> = {
  buyer: [
    {
      items: [
        { href: "/buyer", label: "Overview", icon: LayoutDashboard },
        { href: "/buyer/saved", label: "Saved products", icon: Heart },
      ],
    },
    {
      label: "Procurement",
      items: [
        { href: "/buyer/enquiries", label: "Enquiries", icon: ClipboardList },
        { href: "/buyer/quotations", label: "Quotations", icon: FileText },
        { href: "/buyer/orders", label: "Orders", icon: Package },
      ],
    },
    {
      label: "Logistics",
      items: [
        { href: "/buyer/estimates", label: "Delivery estimates", icon: Gauge },
        { href: "/buyer/tracking", label: "Live tracking", icon: MapPin },
        { href: "/buyer/history", label: "Delivery history", icon: History },
      ],
    },
    { items: [{ href: "/buyer/profile", label: "Profile", icon: UserRound }] },
  ],
  supplier: [
    { items: [{ href: "/supplier", label: "Overview", icon: LayoutDashboard }] },
    {
      label: "Catalogue",
      items: [
        { href: "/supplier/products", label: "Products", icon: Package },
        { href: "/supplier/inventory", label: "Inventory", icon: Boxes },
        { href: "/supplier/warehouses", label: "Warehouses", icon: Warehouse },
      ],
    },
    {
      label: "Sales",
      items: [
        { href: "/supplier/enquiries", label: "Enquiries", icon: ClipboardList },
        { href: "/supplier/quotations", label: "Quotations", icon: FileText },
        { href: "/supplier/orders", label: "Orders", icon: Package },
        { href: "/supplier/reports", label: "Sales reports", icon: FileBarChart },
      ],
    },
    { items: [{ href: "/supplier/profile", label: "Profile", icon: UserRound }] },
  ],
  transport: [
    { items: [{ href: "/transport", label: "Overview", icon: LayoutDashboard }] },
    {
      label: "Fleet",
      items: [
        { href: "/transport/vehicles", label: "Vehicles", icon: Truck },
        { href: "/transport/drivers", label: "Drivers", icon: Users },
        { href: "/transport/availability", label: "Availability", icon: Gauge },
        { href: "/transport/rates", label: "Transport rates", icon: Coins },
      ],
    },
    {
      label: "Work",
      items: [
        { href: "/transport/requests", label: "Delivery requests", icon: ClipboardList },
        { href: "/transport/assignments", label: "Assignments", icon: Route },
        { href: "/transport/history", label: "Delivery history", icon: History },
      ],
    },
  ],
  dispatcher: [
    { items: [{ href: "/dispatcher", label: "Delivery queue", icon: LayoutDashboard }] },
    {
      label: "Planning",
      items: [
        { href: "/dispatcher/planning", label: "Delivery planning", icon: Route },
        { href: "/dispatcher/suitability", label: "Suitability", icon: ShieldCheck },
        { href: "/dispatcher/assignments", label: "Assignments", icon: Truck },
      ],
    },
    {
      label: "Operations",
      items: [
        { href: "/dispatcher/tracking", label: "Live tracking", icon: Radio },
        { href: "/dispatcher/exceptions", label: "Exceptions", icon: TriangleAlert },
      ],
    },
    {
      label: "Haulage desk",
      items: [
        { href: "/dispatcher/inquiries", label: "Inquiries", icon: Inbox },
        { href: "/dispatcher/haul-orders", label: "Haulage orders", icon: Package },
        { href: "/dispatcher/shipments", label: "Shipments", icon: Truck },
        { href: "/dispatcher/clients", label: "Client book", icon: BookUser },
      ],
    },
    {
      label: "Nepal network",
      items: [
        { href: "/dispatcher/area", label: "Area covered", icon: MapIcon },
        { href: "/dispatcher/routes", label: "Route intelligence", icon: Route },
        { href: "/dispatcher/shared-loads", label: "Shared loads", icon: Combine },
        { href: "/dispatcher/transfer-yards", label: "Transfer yards", icon: Container },
      ],
    },
  ],
  admin: [
    { items: [{ href: "/admin", label: "Overview", icon: LayoutDashboard }] },
    {
      label: "Marketplace",
      items: [
        { href: "/admin/buyers", label: "Buyers", icon: UserRound },
        { href: "/admin/suppliers", label: "Suppliers", icon: Warehouse },
        { href: "/admin/products", label: "Products", icon: Package },
        { href: "/admin/categories", label: "Categories", icon: Tags },
        { href: "/admin/users", label: "Users", icon: Users },
      ],
    },
    {
      label: "Supply",
      collapsible: true,
      items: [
        { href: "/admin/supplier/inventory", label: "Inventory", icon: Boxes },
        { href: "/admin/supplier/warehouses", label: "Warehouses", icon: Warehouse },
        { href: "/admin/supplier/enquiries", label: "Enquiries", icon: ClipboardList },
        { href: "/admin/supplier/quotations", label: "Quotations", icon: FileText },
        { href: "/admin/supplier/orders", label: "Orders", icon: Package },
        { href: "/admin/supplier/reports", label: "Sales reports", icon: FileBarChart },
      ],
    },
    {
      label: "Fleet",
      collapsible: true,
      items: [
        { href: "/admin/vehicles", label: "Vehicles", icon: Truck },
        { href: "/admin/transport/drivers", label: "Drivers", icon: Users },
        { href: "/admin/transport/availability", label: "Availability", icon: Gauge },
        { href: "/admin/rates", label: "Fuel & pricing rates", icon: Coins },
        { href: "/admin/transport/history", label: "Delivery history", icon: History },
      ],
    },
    {
      label: "Dispatch",
      collapsible: true,
      items: [
        { href: "/admin/dispatch", label: "Dispatch board", icon: Navigation },
        { href: "/admin/dispatcher", label: "Delivery queue", icon: ClipboardList },
        { href: "/admin/dispatcher/planning", label: "Delivery planning", icon: Route },
        { href: "/admin/dispatcher/suitability", label: "Suitability", icon: ShieldCheck },
        { href: "/admin/dispatcher/assignments", label: "Assignments", icon: Truck },
        { href: "/admin/dispatcher/tracking", label: "Live tracking", icon: Radio },
        { href: "/admin/dispatcher/exceptions", label: "Exceptions", icon: TriangleAlert },
      ],
    },
    {
      label: "Haulage desk",
      collapsible: true,
      items: [
        { href: "/admin/dispatcher/inquiries", label: "Inquiries", icon: Inbox },
        { href: "/admin/dispatcher/haul-orders", label: "Haulage orders", icon: Package },
        { href: "/admin/dispatcher/shipments", label: "Shipments", icon: Truck },
        { href: "/admin/dispatcher/clients", label: "Client book", icon: BookUser },
      ],
    },
    {
      label: "Nepal network",
      collapsible: true,
      items: [
        { href: "/admin/dispatcher/area", label: "Area covered", icon: MapIcon },
        { href: "/admin/dispatcher/routes", label: "Route intelligence", icon: Route },
        { href: "/admin/roads", label: "Roads & conditions", icon: Route },
        { href: "/admin/dispatcher/shared-loads", label: "Shared loads", icon: Combine },
        { href: "/admin/dispatcher/transfer-yards", label: "Transfer yards", icon: Container },
        { href: "/admin/truck-limits", label: "Truck limits", icon: SlidersHorizontal },
        { href: "/admin/haulage-pricing", label: "Haulage pricing", icon: Calculator },
      ],
    },
    {
      label: "Platform",
      items: [
        { href: "/admin/reports", label: "Reports", icon: FileBarChart },
        { href: "/admin/settings", label: "Settings", icon: Settings },
      ],
    },
  ],
  driver: [
    { items: [{ href: "/driver", label: "My jobs", icon: ClipboardList }] },
    {
      items: [
        { href: "/driver/navigation", label: "Navigation", icon: Navigation },
        { href: "/driver/proof", label: "Proof of delivery", icon: Camera },
        { href: "/driver/history", label: "History", icon: History },
        { href: "/driver/issues", label: "Report issue", icon: Wrench },
      ],
    },
  ],
};

export const ROLE_WORKSPACE_TITLE: Record<Role, string> = {
  buyer: "Buyer workspace",
  supplier: "Supplier workspace",
  transport: "Transport workspace",
  dispatcher: "Dispatch control",
  admin: "Admin console",
  driver: "Driver",
};
