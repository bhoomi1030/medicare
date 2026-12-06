import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Clock,
  Filter,
  Search,
  Star,
  Stethoscope,
} from 'lucide-react';
import { toast } from 'sonner';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import {
  Button,
  Card,
  EmptyState,
  Input,
  LoadingSpinner,
  Pagination,
  Select,
} from '../../components/ui';
import { api, getApiErrorMessage } from '../../services/api';
import { DoctorSummary, PaginatedResponse, PaginationMeta } from '../../types';
import { formatINR, formatSlotTime, getInitials } from '../../utils/format';

export function FindDoctorsPage() {
  const [doctors, setDoctors] = useState<DoctorSummary[]>([]);
  const [specializations, setSpecializations] = useState<string[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [selectedSpec, setSelectedSpec] = useState('All');
  const [showFilters, setShowFilters] = useState(false);
  const [minExperience, setMinExperience] = useState('');
  const [minRating, setMinRating] = useState('');
  const [maxFee, setMaxFee] = useState('');
  const [availability, setAvailability] = useState('');
  const [sort, setSort] = useState('rating');
  const [page, setPage] = useState(1);

  const fetchSpecializations = async () => {
    try {
      const res = await api.get<{ specializations: string[] }>(
        '/doctors/specializations'
      );
      setSpecializations(res.data.specializations);
    } catch {
      // non-fatal
    }
  };

  const fetchDoctors = async (targetPage = page) => {
    setLoading(true);
    try {
      const params: Record<string, string | number> = {
        page: targetPage,
        limit: 10,
        sort,
      };
      if (search.trim()) params.search = search.trim();
      if (selectedSpec !== 'All') params.specialization = selectedSpec;
      if (minExperience) params.minExperience = minExperience;
      if (minRating) params.minRating = minRating;
      if (maxFee) params.maxFee = maxFee;
      if (availability) params.availability = availability;

      const res = await api.get<PaginatedResponse<DoctorSummary>>('/doctors', {
        params,
      });
      setDoctors(res.data.data);
      setPagination(res.data.pagination);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to load doctors'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSpecializations();
  }, []);

  useEffect(() => {
    fetchDoctors(page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, selectedSpec, sort, availability]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchDoctors(1);
  };

  const handleClearFilters = () => {
    setSearch('');
    setSelectedSpec('All');
    setMinExperience('');
    setMinRating('');
    setMaxFee('');
    setAvailability('');
    setSort('rating');
    setPage(1);
    fetchDoctors(1);
  };

  return (
    <DashboardLayout
      title="Find Doctors"
      subtitle="Search by doctor name, specialization, or symptoms (e.g. fever, chest, skin)"
    >
      <div className="space-y-5">
        {/* Search & Filter Bar */}
        <Card className="p-4">
          <form onSubmit={handleSearchSubmit} className="flex flex-wrap gap-3">
            <div className="relative min-w-[240px] flex-1">
              <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name, specialization or symptom (e.g. fever)..."
                className="pl-10"
              />
            </div>
            <Button type="submit">Search</Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowFilters((v) => !v)}
            >
              <Filter className="h-4 w-4" />
              Filters
            </Button>
          </form>

          {/* Specialization Chips */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {['All', ...specializations].map((spec) => {
              const active = selectedSpec === spec;
              return (
                <button
                  key={spec}
                  type="button"
                  onClick={() => {
                    setSelectedSpec(spec);
                    setPage(1);
                  }}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-teal-800 text-white'
                      : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {spec}
                </button>
              );
            })}
          </div>

          {/* Expandable Advanced Filters */}
          {showFilters && (
            <div className="mt-4 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-5">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Min Experience (yrs)
                </label>
                <Input
                  type="number"
                  min={0}
                  placeholder="e.g. 5"
                  value={minExperience}
                  onChange={(e) => setMinExperience(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Min Rating
                </label>
                <Select
                  value={minRating}
                  onChange={(e) => setMinRating(e.target.value)}
                >
                  <option value="">Any rating</option>
                  <option value="4.5">4.5+ stars</option>
                  <option value="4.0">4.0+ stars</option>
                </Select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Max Fee (₹)
                </label>
                <Input
                  type="number"
                  min={0}
                  placeholder="e.g. 800"
                  value={maxFee}
                  onChange={(e) => setMaxFee(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Availability
                </label>
                <Select
                  value={availability}
                  onChange={(e) => {
                    setAvailability(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">Any day</option>
                  <option value="today">Available Today</option>
                  <option value="tomorrow">Available Tomorrow</option>
                </Select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Sort By
                </label>
                <Select
                  value={sort}
                  onChange={(e) => {
                    setSort(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="rating">Highest Rating</option>
                  <option value="fee_asc">Lowest Consultation Fee</option>
                  <option value="experience">Highest Experience</option>
                </Select>
              </div>
              <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-5">
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    setPage(1);
                    fetchDoctors(1);
                  }}
                >
                  Apply Filters
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleClearFilters}
                >
                  Reset All
                </Button>
              </div>
            </div>
          )}
        </Card>

        {/* Doctor Grid */}
        {loading ? (
          <LoadingSpinner label="Searching verified specialists..." />
        ) : doctors.length === 0 ? (
          <EmptyState
            icon={<Stethoscope className="h-6 w-6" />}
            title="No doctors found"
            description="Try clearing a filter or searching by another symptom or specialization."
            action={
              <Button variant="outline" size="sm" onClick={handleClearFilters}>
                Reset Filters
              </Button>
            }
          />
        ) : (
          <>
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {doctors.map((doc) => (
                <Card key={doc.id} className="flex flex-col justify-between p-5">
                  <div>
                    <div className="flex items-start gap-3.5">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-teal-800 text-sm font-bold text-white">
                        {getInitials(doc.name)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="truncate text-base font-bold text-slate-900">
                          {doc.name}
                        </h3>
                        <p className="text-sm font-medium text-teal-800">
                          {doc.specialization}
                        </p>
                        <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                          <span>{doc.experienceYears} yrs exp</span>
                          <span>•</span>
                          <span className="inline-flex items-center gap-1 font-semibold text-amber-600">
                            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                            {doc.rating.toFixed(1)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3.5 py-2.5 text-xs">
                      <span className="text-slate-600">
                        Consultation:{' '}
                        <strong className="text-slate-900">
                          {formatINR(doc.consultationFee)}
                        </strong>
                      </span>
                      <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                        <Clock className="h-3.5 w-3.5" />
                        {doc.nextAvailableSlot
                          ? `${doc.nextAvailableSlot.date === new Date().toISOString().slice(0, 10) ? 'Today' : doc.nextAvailableSlot.label.split(' ')[0]} ${formatSlotTime(doc.nextAvailableSlot.slotTime)}`
                          : 'Check schedule'}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2.5">
                    <Link to={`/patient/book/${doc.id}`}>
                      <Button className="w-full" size="sm">
                        Book Now
                      </Button>
                    </Link>
                    <Link to={`/patient/doctors/${doc.id}`}>
                      <Button variant="outline" className="w-full" size="sm">
                        View Profile
                      </Button>
                    </Link>
                  </div>
                </Card>
              ))}
            </div>

            <Pagination meta={pagination} onPageChange={(p) => setPage(p)} />
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
