import React, { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { ModuleKey, UserRole } from '../../types';
import { INITIAL_BRANCHES } from '../../data/mockData';
import {
  ShieldCheck,
  Users,
  Check,
  Lock,
} from 'lucide-react';

const MODULE_LABELS: { key: ModuleKey; label: string }[] = [
  { key: 'pos', label: 'POS Terminal & Checkout' },
  { key: 'sales', label: 'Sales Invoices, Drafts & Quotes' },
  { key: 'inventory', label: 'Inventory, Transfers & Labels' },
  { key: 'purchases', label: 'Procurement & Suppliers' },
  { key: 'finance', label: 'Finance, Accounts & Expenses' },
  { key: 'reports', label: 'Executive Reports & AI' },
  { key: 'settings', label: 'System Settings & Security' },
];

export const UserSecurityView: React.FC = () => {
  const {
    rolePermissions,
    toggleRolePermission,
    employees,
    activeRole,
    setActiveRole,
  } = useStore();

  const [selectedRole, setSelectedRole] = useState<UserRole>(rolePermissions[0]?.role || 'business_owner');
  const [activeTab, setActiveTab] = useState<'matrix' | 'users'>('matrix');

  const activePermissionProfile =
    rolePermissions.find((rp) => rp.role === selectedRole) || rolePermissions[0];

  return (
    <div className="flex-1 p-6 space-y-6 overflow-y-auto bg-[#e8ecf0]/60 dark:bg-slate-950">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
            User Security, Role Permissions &amp; Access Control
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Configure granular View / Create / Edit / Delete privileges per RetailMan role and review active terminal staff
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab('matrix')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border ${
              activeTab === 'matrix'
                ? 'bg-[#152c4d] text-white border-[#152c4d]'
                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Role Permission Matrix</span>
          </button>
          <button
            onClick={() => setActiveTab('users')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border ${
              activeTab === 'users'
                ? 'bg-[#152c4d] text-white border-[#152c4d]'
                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Authorized Staff ({employees.length})</span>
          </button>
        </div>
      </div>

      {activeTab === 'matrix' && activePermissionProfile && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Role Selector List */}
          <div className="lg:col-span-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
              System Roles
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {rolePermissions.map((rp) => {
                const isSelected = rp.role === activePermissionProfile.role;
                const isCurrentSession = rp.role === activeRole;
                return (
                  <div
                    key={rp.role}
                    onClick={() => setSelectedRole(rp.role)}
                    className={`p-3.5 cursor-pointer flex items-center justify-between transition-colors ${
                      isSelected
                        ? 'bg-sky-50/70 dark:bg-slate-800 border-l-4 border-[#3097D1]'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <div>
                      <div className="font-bold text-xs text-slate-900 dark:text-white">{rp.label}</div>
                      <div className="text-[11px] font-mono text-slate-400">{rp.role}</div>
                    </div>
                    {isCurrentSession ? (
                      <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                        Active Session
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveRole(rp.role);
                        }}
                        className="text-[11px] font-semibold text-[#3097D1] hover:underline"
                      >
                        Switch to Role
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Permission Grid */}
          <div className="lg:col-span-8 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Lock className="w-4 h-4 text-[#3097D1]" />
                  <span>{activePermissionProfile.label} — Module Privileges</span>
                </h2>
              </div>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Click any checkbox to toggle live RBAC policy
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 font-semibold">
                  <tr>
                    <th className="py-3 px-4">ERP Module</th>
                    <th className="py-3 px-4 text-center">View</th>
                    <th className="py-3 px-4 text-center">Create</th>
                    <th className="py-3 px-4 text-center">Edit</th>
                    <th className="py-3 px-4 text-center">Delete</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {MODULE_LABELS.map((mod) => {
                    const perms = activePermissionProfile.permissions[mod.key];
                    return (
                      <tr key={mod.key} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="py-3 px-4 font-semibold text-slate-800 dark:text-slate-200">
                          {mod.label}
                        </td>
                        {(['view', 'create', 'edit', 'delete'] as const).map((action) => {
                          const enabled = Boolean(perms?.[action]);
                          return (
                            <td key={action} className="py-3 px-4 text-center">
                              <button
                                type="button"
                                onClick={() =>
                                  toggleRolePermission(activePermissionProfile.role, mod.key, action)
                                }
                                aria-label={`Toggle ${action} for ${mod.label}`}
                                className={`w-6 h-6 rounded-md inline-flex items-center justify-center border transition-colors ${
                                  enabled
                                    ? 'bg-[#3097D1] border-[#3097D1] text-white'
                                    : 'bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-transparent hover:border-slate-400'
                                }`}
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'users' && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 font-semibold">
                <tr>
                  <th className="py-3 px-4">Staff Member</th>
                  <th className="py-3 px-4">Assigned Role</th>
                  <th className="py-3 px-4">Branch Location</th>
                  <th className="py-3 px-4">Contact</th>
                  <th className="py-3 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {employees.map((emp) => {
                  const branchName =
                    INITIAL_BRANCHES.find((b) => b.id === emp.branchId)?.name.split(' - ')[0] ||
                    emp.branchId;
                  return (
                    <tr key={emp.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white">
                        {emp.name}
                      </td>
                      <td className="py-3 px-4 text-slate-700 dark:text-slate-300">{emp.role}</td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-400">{branchName}</td>
                      <td className="py-3 px-4 text-slate-500 dark:text-slate-400">{emp.email}</td>
                      <td className="py-3 px-4 text-right font-semibold capitalize text-emerald-700 dark:text-emerald-400">
                        {emp.status.replace('_', ' ')}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
