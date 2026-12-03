import React, { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { ShipmentTracking } from '../../types';
import {
  Truck,
  Package,
  CheckCircle2,
  Clock,
  AlertCircle,
  Thermometer,
  MapPin,
  Calendar,
  DollarSign,
  Plus,
  ExternalLink,
  X,
  Search,
  Filter,
} from 'lucide-react';

export const ShipmentTrackingTab: React.FC = () => {
  const { shipments, createShipment, updateShipmentStatus } = useStore();

  const [filterType, setFilterType] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [isNewShipmentModalOpen, setIsNewShipmentModalOpen] = useState(false);
  const [selectedShipment, setSelectedShipment] = useState<ShipmentTracking | null>(null);

  // New Shipment Form State
  const [carrier, setCarrier] = useState('Apex Express Fleet');
  const [type, setType] = useState<ShipmentTracking['type']>('Inter-Branch Transfer');
  const [referenceNumber, setReferenceNumber] = useState(`REF-${Math.floor(1000 + Math.random() * 9000)}`);
  const [origin, setOrigin] = useState('Central Distribution Center');
  const [destination, setDestination] = useState('Flagship Store');
  const [itemCount, setItemCount] = useState(40);
  const [shippingCost, setShippingCost] = useState(35.0);
  const [isTempControlled, setIsTempControlled] = useState(false);
  const [targetTemp, setTargetTemp] = useState('3.8°C');

  const handleCreateShipment = (e: React.FormEvent) => {
    e.preventDefault();
    const trackingNum = `TRK-${Math.floor(100000 + Math.random() * 900000)}`;

    createShipment({
      trackingNumber: trackingNum,
      carrier,
      type,
      referenceId: 'ref-' + Date.now(),
      referenceNumber,
      origin,
      destination,
      status: 'In Transit',
      eta: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      shippingCost,
      itemCount,
      temperatureControlled: isTempControlled,
      currentTemp: isTempControlled ? targetTemp : undefined,
      milestones: [
        {
          step: 'Cargo Manifest & Staging',
          timestamp: new Date().toISOString(),
          location: origin,
          completed: true,
        },
        {
          step: 'Carrier Pickup & Dispatch',
          timestamp: new Date().toISOString(),
          location: origin,
          completed: true,
        },
        {
          step: 'Line-Haul In Transit',
          timestamp: '',
          location: 'Highway Corridor',
          completed: false,
        },
        {
          step: 'Dock Inbound Receiving Gate',
          timestamp: '',
          location: destination,
          completed: false,
        },
      ],
    });

    setIsNewShipmentModalOpen(false);
  };

  const filteredShipments = shipments.filter((shp) => {
    const matchesType = filterType === 'All' || shp.type === filterType;
    const matchesSearch =
      shp.trackingNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      shp.carrier.toLowerCase().includes(searchQuery.toLowerCase()) ||
      shp.referenceNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      shp.origin.toLowerCase().includes(searchQuery.toLowerCase()) ||
      shp.destination.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesType && matchesSearch;
  });

  const activeInTransitCount = shipments.filter(
    (s) => s.status === 'In Transit' || s.status === 'Picked Up' || s.status === 'Order Placed'
  ).length;
  const deliveredCount = shipments.filter((s) => s.status === 'Delivered').length;

  return (
    <div className="space-y-4">
      {/* Top Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Shipments</div>
            <div className="text-xl font-extrabold text-slate-900">{shipments.length} Cargoes</div>
            <div className="text-[10px] text-slate-500">Inbound POs & branch transfers</div>
          </div>
          <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl">
            <Truck className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-blue-600">Active In Transit</div>
            <div className="text-xl font-extrabold text-blue-700">{activeInTransitCount} Dispatches</div>
            <div className="text-[10px] text-slate-500">Live GPS & courier tracking</div>
          </div>
          <div className="p-2.5 bg-blue-50 text-blue-600 rounded-xl">
            <Package className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-600">Delivered & Closed</div>
            <div className="text-xl font-extrabold text-emerald-700">{deliveredCount} Fulfilled</div>
            <div className="text-[10px] text-slate-500">100% on-time SLA rate</div>
          </div>
          <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Action Header & Filters */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search tracking #, carrier, origin..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
            />
          </div>

          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600"
          >
            <option value="All">All Freight Types</option>
            <option value="Purchase Order Inbound">PO Inbound</option>
            <option value="Inter-Branch Transfer">Inter-Branch Transfer</option>
            <option value="Direct Store Delivery">Direct Store Delivery</option>
          </select>
        </div>

        <button
          id="btn-register-new-shipment"
          onClick={() => setIsNewShipmentModalOpen(true)}
          className="w-full sm:w-auto px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-xs flex items-center justify-center gap-1.5 transition-colors shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Register Shipment</span>
        </button>
      </div>

      {/* Shipment Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredShipments.map((shp) => {
          const isDelivered = shp.status === 'Delivered';
          return (
            <div
              key={shp.id}
              className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 space-y-3 hover:border-indigo-200 transition-all"
            >
              {/* Top Row */}
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-extrabold text-sm text-slate-900">
                      {shp.trackingNumber}
                    </span>
                    {shp.temperatureControlled && (
                      <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-cyan-50 text-cyan-700 border border-cyan-200">
                        <Thermometer className="w-3 h-3" /> {shp.currentTemp || 'Chilled'}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500 font-medium">
                    {shp.type} &bull; Ref: <span className="font-mono font-bold text-slate-700">{shp.referenceNumber}</span>
                  </div>
                </div>

                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold ${
                    isDelivered
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-blue-50 text-blue-700 border border-blue-200 animate-pulse'
                  }`}
                >
                  {isDelivered ? <CheckCircle2 className="w-3 h-3" /> : <Truck className="w-3 h-3" />}
                  {shp.status}
                </span>
              </div>

              {/* Origin -> Destination Route */}
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 flex items-center justify-between text-xs">
                <div>
                  <div className="text-[10px] uppercase font-bold text-slate-400">Origin</div>
                  <div className="font-bold text-slate-800">{shp.origin}</div>
                </div>
                <div className="px-3 text-slate-300">&rarr;</div>
                <div className="text-right">
                  <div className="text-[10px] uppercase font-bold text-slate-400">Destination</div>
                  <div className="font-bold text-indigo-700">{shp.destination}</div>
                </div>
              </div>

              {/* Carrier & ETA */}
              <div className="grid grid-cols-3 gap-2 text-[11px]">
                <div className="bg-slate-50 p-2 rounded-lg">
                  <div className="text-slate-400 font-semibold">Carrier</div>
                  <div className="font-bold text-slate-800 truncate">{shp.carrier}</div>
                </div>
                <div className="bg-slate-50 p-2 rounded-lg">
                  <div className="text-slate-400 font-semibold">Package Size</div>
                  <div className="font-bold text-slate-800">{shp.itemCount} Units</div>
                </div>
                <div className="bg-slate-50 p-2 rounded-lg">
                  <div className="text-slate-400 font-semibold">ETA Date</div>
                  <div className="font-bold text-slate-800">
                    {new Date(shp.eta).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                  </div>
                </div>
              </div>

              {/* Milestone Tracker Steps */}
              <div className="space-y-1.5 pt-1">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Tracking Milestones
                </div>
                <div className="space-y-1">
                  {shp.milestones.map((m, idx) => (
                    <div key={idx} className="flex items-center gap-2 text-xs">
                      <div
                        className={`w-3.5 h-3.5 rounded-full flex items-center justify-center text-[9px] shrink-0 ${
                          m.completed
                            ? 'bg-emerald-500 text-white'
                            : 'bg-slate-200 text-slate-500'
                        }`}
                      >
                        {m.completed ? '✓' : idx + 1}
                      </div>
                      <span className={`text-[11px] ${m.completed ? 'font-semibold text-slate-800' : 'text-slate-400'}`}>
                        {m.step}
                      </span>
                      {m.timestamp && (
                        <span className="text-[10px] text-slate-400 ml-auto font-mono">
                          {new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Action Button */}
              {!isDelivered && (
                <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-2">
                  <button
                    onClick={() => updateShipmentStatus(shp.id, 'Delivered')}
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Mark as Delivered & Ingest</span>
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* New Shipment Modal */}
      {isNewShipmentModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in duration-150">
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Truck className="w-5 h-5 text-indigo-400" />
                <div>
                  <h3 className="font-extrabold text-sm">Register Inbound / Outbound Freight</h3>
                  <p className="text-[11px] text-slate-400">Add live tracking for courier or internal transit</p>
                </div>
              </div>
              <button
                onClick={() => setIsNewShipmentModalOpen(false)}
                className="p-1 text-slate-400 hover:text-white rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateShipment} className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Carrier Fleet</label>
                  <select
                    value={carrier}
                    onChange={(e) => setCarrier(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                  >
                    <option value="Apex Express Fleet">Apex Express Fleet</option>
                    <option value="DHL Freight">DHL Freight</option>
                    <option value="FedEx Ground">FedEx Ground</option>
                    <option value="CityCourier Local">CityCourier Local</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Shipment Type</label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                  >
                    <option value="Inter-Branch Transfer">Inter-Branch Transfer</option>
                    <option value="Purchase Order Inbound">Purchase Order Inbound</option>
                    <option value="Direct Store Delivery">Direct Store Delivery</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Origin Facility</label>
                  <input
                    type="text"
                    value={origin}
                    onChange={(e) => setOrigin(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Destination Facility</label>
                  <input
                    type="text"
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Total Unit Count</label>
                  <input
                    type="number"
                    value={itemCount}
                    onChange={(e) => setItemCount(parseInt(e.target.value) || 1)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Freight Cost ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={shippingCost}
                    onChange={(e) => setShippingCost(parseFloat(e.target.value) || 0)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold"
                  />
                </div>
              </div>

              <div className="p-3 bg-cyan-50/50 rounded-xl border border-cyan-200/60 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <Thermometer className="w-4 h-4 text-cyan-600" />
                  <div>
                    <div className="font-bold text-slate-900">Cold-Chain Temperature Controlled</div>
                    <div className="text-[10px] text-slate-500">Monitor perishable food / pharma climate</div>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={isTempControlled}
                  onChange={(e) => setIsTempControlled(e.target.checked)}
                  className="w-4 h-4 text-indigo-600 rounded"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsNewShipmentModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-xs flex items-center gap-1.5 transition-colors"
                >
                  <Truck className="w-3.5 h-3.5" />
                  <span>Register Shipment</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
