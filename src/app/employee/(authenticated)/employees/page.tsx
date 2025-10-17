"use client";

import { useState, useEffect, useCallback } from "react";
import { useEmployeeAuth } from "@/contexts/EmployeeAuthContext";
import InfoCard from "@/components/ui/InfoCard";
import EmptyState from "@/components/ui/EmptyState";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import { useToast } from "@/components/Toast";
import { logger } from '@/lib/logger';

// Position badge component
function PositionBadge({ position }: { position: string }) {
  const badges: Record<string, { label: string; color: string }> = {
    ceo: { label: "CEO", color: "purple" },
    manager: { label: "Manager", color: "blue" },
    dispatcher: { label: "Dispatcher", color: "cyan" },
    hvac_tech: { label: "HVAC Tech", color: "green" },
    apprentice: { label: "Apprentice", color: "yellow" },
  };

  const badge = badges[position] || { label: position, color: "gray" };
  const colors: Record<string, string> = {
    purple: "bg-purple-500/20 text-purple-300 border-purple-500/30",
    blue: "bg-blue-500/20 text-blue-300 border-blue-500/30",
    cyan: "bg-cyan-500/20 text-cyan-300 border-cyan-500/30",
    green: "bg-green-500/20 text-green-300 border-green-500/30",
    yellow: "bg-yellow-500/20 text-yellow-300 border-yellow-500/30",
    gray: "bg-white/10 text-white/60 border-white/20",
  };

  return (
    <span className={`px-2 py-1 rounded-full text-xs font-medium border ${colors[badge.color]}`}>
      {badge.label}
    </span>
  );
}

interface Employee {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  position: string;
  employment_type: string;
  hourly_rate: number | null;
  salary: number | null;
  hire_date: string | null;
  termination_date: string | null;
  profile_picture_url: string | null;
  manager: { id: string; first_name: string; last_name: string } | null;
  technician: { id: string; first_name: string; last_name: string } | null;
  pto_hours: number | null;
  sick_hours: number | null;
}

interface EmployeeProfile extends Employee {
  stats: {
    total_hours_worked_30_days: number;
    completed_jobs: number;
    total_revenue: number;
    pending_pto_requests: number;
  };
  time_entries: any[];
  work_orders: any[];
  pto_requests: any[];
  position_history: any[];
}

export default function EmployeesPage() {
  const { employee, permissions } = useEmployeeAuth();
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<"time" | "pto" | "paystubs" | "team">(
    employee?.position === "hvac_tech" || employee?.position === "apprentice" ? "time" : "team"
  );

  // Employee list state
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [positionFilter, setPositionFilter] = useState<string>("");
  const [employmentFilter, setEmploymentFilter] = useState<string>("");

  // Employee profile modal state
  const [selectedEmployee, setSelectedEmployee] = useState<EmployeeProfile | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(false);

  const canManageEmployees = permissions?.employee_management_access === "write" || permissions?.employee_management_access === "admin";

  // Load employees
  const loadEmployees = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (searchQuery) params.append("search", searchQuery);
      if (positionFilter) params.append("position", positionFilter);
      if (employmentFilter) params.append("employment_type", employmentFilter);

      const response = await fetch(`/api/employee/employees?${params.toString()}`);
      if (!response.ok) throw new Error("Failed to load employees");

      const data = await response.json();
      setEmployees(data);
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Error loading employees');
      showToast("Failed to load employees", "error");
    } finally {
      setLoading(false);
    }
  }, [searchQuery, positionFilter, employmentFilter, showToast]);

  // Load employee profile
  const loadEmployeeProfile = async (employeeId: string) => {
    try {
      setLoadingProfile(true);
      const response = await fetch(`/api/employee/employees/${employeeId}`);
      if (!response.ok) throw new Error("Failed to load employee profile");

      const data = await response.json();
      setSelectedEmployee(data);
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Error loading employee profile');
      showToast("Failed to load employee profile", "error");
    } finally {
      setLoadingProfile(false);
    }
  };

  useEffect(() => {
    if (activeTab === "team" && canManageEmployees) {
      loadEmployees();
    }
  }, [activeTab, canManageEmployees, loadEmployees]);

  // Format currency
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount);
  };

  // Format date
  const formatDate = (dateString: string | null) => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  // Get initials for avatar
  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  };

  // Calculate stats for team overview
  const teamStats = {
    total: employees.length,
    active: employees.filter(e => !e.termination_date).length,
    techs: employees.filter(e => e.position === "hvac_tech").length,
    apprentices: employees.filter(e => e.position === "apprentice").length,
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold">
            {canManageEmployees ? "Employee Management" : "My Dashboard"}
          </h1>
          <p className="text-white/60 mt-1">
            {canManageEmployees ? "Manage team members and track performance" : "Track your time and view pay stubs"}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-white/10">
        {canManageEmployees && (
          <button
            onClick={() => setActiveTab("team")}
            className={`px-6 py-3 font-medium transition border-b-2 ${
              activeTab === "team"
                ? "border-blue-500 text-white"
                : "border-transparent text-white/60 hover:text-white"
            }`}
          >
            👥 Team
          </button>
        )}
        <button
          onClick={() => setActiveTab("time")}
          className={`px-6 py-3 font-medium transition border-b-2 ${
            activeTab === "time"
              ? "border-blue-500 text-white"
              : "border-transparent text-white/60 hover:text-white"
          }`}
        >
          ⏰ Time Tracking
        </button>
        <button
          onClick={() => setActiveTab("pto")}
          className={`px-6 py-3 font-medium transition border-b-2 ${
            activeTab === "pto"
              ? "border-blue-500 text-white"
              : "border-transparent text-white/60 hover:text-white"
          }`}
        >
          🏖️ Time Off
        </button>
        <button
          onClick={() => setActiveTab("paystubs")}
          className={`px-6 py-3 font-medium transition border-b-2 ${
            activeTab === "paystubs"
              ? "border-blue-500 text-white"
              : "border-transparent text-white/60 hover:text-white"
          }`}
        >
          💰 Pay Stubs
        </button>
      </div>

      {/* Content */}
      {activeTab === "time" && (
        <div className="space-y-6">
          {/* Clock In/Out */}
          <div className="glass rounded-xl p-8 text-center">
            <div className="text-6xl mb-4">⏰</div>
            <h2 className="text-2xl font-semibold mb-2">Time Clock</h2>
            <p className="text-white/60 mb-6">Not currently clocked in</p>
            <button className="btn btn-primary btn-lg">
              🕐 Clock In
            </button>
          </div>

          {/* Recent Entries */}
          <div className="glass rounded-xl p-6">
            <h3 className="text-xl font-semibold mb-4">Recent Time Entries</h3>
            <EmptyState
              icon="⏰"
              title="Time tracking coming soon"
              description="Clock in/out functionality will be available soon"
            />
          </div>
        </div>
      )}

      {activeTab === "pto" && (
        <div className="space-y-6">
          {/* PTO Balance */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <InfoCard
              icon={<span className="text-2xl">🏖️</span>}
              value={`${employee?.pto_hours || 0} hrs`}
              label="PTO Available"
              color="green"
            />
            <InfoCard
              icon={<span className="text-2xl">🤒</span>}
              value={`${employee?.sick_hours || 0} hrs`}
              label="Sick Hours"
              color="blue"
            />
            <InfoCard
              icon={<span className="text-2xl">📅</span>}
              value="0"
              label="Pending Requests"
              color="yellow"
            />
          </div>

          {/* Request Time Off */}
          <div className="glass rounded-xl p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-semibold">Time Off Requests</h3>
              <button className="btn btn-primary">Request Time Off</button>
            </div>
            <EmptyState
              icon="🏖️"
              title="No time off requests"
              description="You haven't requested any time off yet"
            />
          </div>
        </div>
      )}

      {activeTab === "paystubs" && (
        <div className="glass rounded-xl p-6">
          <h3 className="text-xl font-semibold mb-6">Pay Stubs</h3>
          <EmptyState
            icon="💰"
            title="Pay stubs coming soon"
            description="View and download your pay stubs when this feature is available"
          />
        </div>
      )}

      {activeTab === "team" && canManageEmployees && (
        <div className="space-y-6">
          {/* Team Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <InfoCard
              icon={<span className="text-2xl">👥</span>}
              value={teamStats.active.toString()}
              label="Active Employees"
              color="blue"
            />
            <InfoCard
              icon={<span className="text-2xl">🔧</span>}
              value={teamStats.techs.toString()}
              label="Technicians"
              color="green"
            />
            <InfoCard
              icon={<span className="text-2xl">📚</span>}
              value={teamStats.apprentices.toString()}
              label="Apprentices"
              color="yellow"
            />
            <InfoCard
              icon={<span className="text-2xl">📊</span>}
              value={teamStats.total.toString()}
              label="Total Employees"
              color="purple"
            />
          </div>

          {/* Search and Filters */}
          <div className="glass rounded-xl p-4">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1">
                <input
                  type="text"
                  placeholder="Search by name, email, or phone..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <select
                value={positionFilter}
                onChange={(e) => setPositionFilter(e.target.value)}
                className="px-4 py-2 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">All Positions</option>
                <option value="ceo">CEO</option>
                <option value="manager">Manager</option>
                <option value="dispatcher">Dispatcher</option>
                <option value="hvac_tech">HVAC Tech</option>
                <option value="apprentice">Apprentice</option>
              </select>
              <select
                value={employmentFilter}
                onChange={(e) => setEmploymentFilter(e.target.value)}
                className="px-4 py-2 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">All Types</option>
                <option value="full_time">Full Time</option>
                <option value="part_time">Part Time</option>
                <option value="contract">Contract</option>
              </select>
            </div>
          </div>

          {/* Employee List */}
          <div className="glass rounded-xl p-6">
            <h3 className="text-xl font-semibold mb-4">Team Members</h3>

            {loading ? (
              <div className="flex justify-center py-12">
                <LoadingSpinner size="large" label="Loading employees..." />
              </div>
            ) : employees.length === 0 ? (
              <EmptyState
                icon="👥"
                title="No employees found"
                description="Try adjusting your search or filters"
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {employees.map((emp) => (
                  <div
                    key={emp.id}
                    onClick={() => loadEmployeeProfile(emp.id)}
                    className="glass rounded-xl p-4 hover-lift cursor-pointer space-y-3"
                  >
                    {/* Avatar and Name */}
                    <div className="flex items-start gap-3">
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-hvac-blue to-hvac-green flex items-center justify-center text-white font-semibold flex-shrink-0">
                        {getInitials(emp.first_name, emp.last_name)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-semibold text-lg truncate">
                          {emp.first_name} {emp.last_name}
                        </h4>
                        <p className="text-sm text-white/60 truncate">{emp.email}</p>
                      </div>
                    </div>

                    {/* Position and Status */}
                    <div className="flex items-center gap-2">
                      <PositionBadge position={emp.position} />
                      {emp.termination_date ? (
                        <span className="px-2 py-1 rounded-full text-xs font-medium bg-red-500/20 text-red-300 border border-red-500/30">
                          Terminated
                        </span>
                      ) : (
                        <span className="px-2 py-1 rounded-full text-xs font-medium bg-green-500/20 text-green-300 border border-green-500/30">
                          Active
                        </span>
                      )}
                    </div>

                    {/* Details */}
                    <div className="space-y-1 text-sm">
                      {emp.phone && (
                        <div className="flex items-center gap-2 text-white/60">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                          </svg>
                          <span className="truncate">{emp.phone}</span>
                        </div>
                      )}
                      {emp.hire_date && (
                        <div className="flex items-center gap-2 text-white/60">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                          <span>Hired {formatDate(emp.hire_date)}</span>
                        </div>
                      )}
                      {emp.manager && (
                        <div className="flex items-center gap-2 text-white/60">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                          </svg>
                          <span className="truncate">Reports to {emp.manager.first_name} {emp.manager.last_name}</span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Employee Profile Modal */}
      {selectedEmployee && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={() => setSelectedEmployee(null)}
        >
          <div
            className="glass rounded-xl p-6 max-w-4xl w-full max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {loadingProfile ? (
              <div className="flex justify-center py-12">
                <LoadingSpinner size="large" label="Loading profile..." />
              </div>
            ) : (
              <>
                {/* Header */}
                <div className="flex items-start justify-between mb-6">
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-full bg-gradient-to-br from-hvac-blue to-hvac-green flex items-center justify-center text-white font-bold text-2xl">
                      {getInitials(selectedEmployee.first_name, selectedEmployee.last_name)}
                    </div>
                    <div>
                      <h2 className="text-2xl font-bold">
                        {selectedEmployee.first_name} {selectedEmployee.last_name}
                      </h2>
                      <div className="flex items-center gap-2 mt-1">
                        <PositionBadge position={selectedEmployee.position} />
                        {selectedEmployee.termination_date ? (
                          <span className="px-2 py-1 rounded-full text-xs font-medium bg-red-500/20 text-red-300 border border-red-500/30">
                            Terminated
                          </span>
                        ) : (
                          <span className="px-2 py-1 rounded-full text-xs font-medium bg-green-500/20 text-green-300 border border-green-500/30">
                            Active
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => setSelectedEmployee(null)}
                    className="text-white/60 hover:text-white transition"
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>

                {/* Stats - Only show for technicians */}
                {(selectedEmployee.position === "hvac_tech" || selectedEmployee.position === "apprentice") && (
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                    <InfoCard
                      icon={<span className="text-xl">⏰</span>}
                      value={`${selectedEmployee.stats.total_hours_worked_30_days.toFixed(1)}h`}
                      label="Hours (30 days)"
                      color="blue"
                    />
                    <InfoCard
                      icon={<span className="text-xl">✅</span>}
                      value={selectedEmployee.stats.completed_jobs.toString()}
                      label="Completed Jobs"
                      color="green"
                    />
                    <InfoCard
                      icon={<span className="text-xl">💰</span>}
                      value={formatCurrency(selectedEmployee.stats.total_revenue)}
                      label="Total Revenue"
                      color="green"
                    />
                    <InfoCard
                      icon={<span className="text-xl">📅</span>}
                      value={selectedEmployee.stats.pending_pto_requests.toString()}
                      label="Pending PTO"
                      color="yellow"
                    />
                  </div>
                )}

                {/* Contact Info */}
                <div className="glass rounded-xl p-4 mb-4">
                  <h3 className="font-semibold mb-3">Contact Information</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                    <div>
                      <span className="text-white/60">Email:</span>
                      <p className="font-medium">{selectedEmployee.email}</p>
                    </div>
                    <div>
                      <span className="text-white/60">Phone:</span>
                      <p className="font-medium">{selectedEmployee.phone || "N/A"}</p>
                    </div>
                    <div>
                      <span className="text-white/60">Employment Type:</span>
                      <p className="font-medium capitalize">{selectedEmployee.employment_type?.replace("_", " ") || "N/A"}</p>
                    </div>
                    <div>
                      <span className="text-white/60">Hire Date:</span>
                      <p className="font-medium">{formatDate(selectedEmployee.hire_date)}</p>
                    </div>
                    {selectedEmployee.manager && (
                      <div>
                        <span className="text-white/60">Manager:</span>
                        <p className="font-medium">
                          {selectedEmployee.manager.first_name} {selectedEmployee.manager.last_name}
                        </p>
                      </div>
                    )}
                    <div>
                      <span className="text-white/60">PTO Balance:</span>
                      <p className="font-medium">{selectedEmployee.pto_hours || 0} hours</p>
                    </div>
                  </div>
                </div>

                {/* Recent Work Orders - Only for technicians */}
                {selectedEmployee.work_orders && selectedEmployee.work_orders.length > 0 && (
                  <div className="glass rounded-xl p-4">
                    <h3 className="font-semibold mb-3">Recent Work Orders</h3>
                    <div className="space-y-2 max-h-60 overflow-y-auto">
                      {selectedEmployee.work_orders.slice(0, 5).map((wo: any) => (
                        <div key={wo.id} className="glass rounded-lg p-3 text-sm">
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="font-medium">{wo.service_type}</p>
                              <p className="text-white/60 text-xs">
                                {wo.customer?.first_name} {wo.customer?.last_name}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="font-semibold text-green-400">{formatCurrency(wo.total_amount || 0)}</p>
                              <p className="text-white/60 text-xs">{formatDate(wo.scheduled_date)}</p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
