import React, { useState } from 'react';
import { toast } from 'sonner';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { Button, Card, Input, Select, Textarea } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { api, getApiErrorMessage } from '../../services/api';
import { User } from '../../types';

const ALL_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function ProfileSettingsPage() {
  const { user, setUser } = useAuth();

  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');

  // Patient fields
  const [age, setAge] = useState(user?.patient?.age ? String(user.patient.age) : '');
  const [gender, setGender] = useState(user?.patient?.gender || '');
  const [bloodGroup, setBloodGroup] = useState(user?.patient?.bloodGroup || '');
  const [address, setAddress] = useState(user?.patient?.address || '');
  const [allergies, setAllergies] = useState(user?.patient?.allergies || '');
  const [emergencyContact, setEmergencyContact] = useState(
    user?.patient?.emergencyContact || ''
  );

  // Doctor fields
  const [specialization, setSpecialization] = useState(
    user?.doctor?.specialization || ''
  );
  const [qualifications, setQualifications] = useState(
    user?.doctor?.qualifications || ''
  );
  const [consultationFee, setConsultationFee] = useState(
    user?.doctor?.consultationFee ? String(user.doctor.consultationFee) : ''
  );
  const [bio, setBio] = useState(user?.doctor?.bio || '');
  const [workingDays, setWorkingDays] = useState<string[]>(
    user?.doctor?.timings?.workingDays || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']
  );
  const [startTime, setStartTime] = useState(
    user?.doctor?.timings?.startTime || '09:00'
  );
  const [endTime, setEndTime] = useState(
    user?.doctor?.timings?.endTime || '17:00'
  );

  // Password fields
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  if (!user) return null;

  const toggleDay = (day: string) => {
    setWorkingDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const payload: Record<string, unknown> = {
        name: name.trim(),
        phone: phone.trim(),
      };
      if (user.role === 'PATIENT') {
        payload.age = age ? Number(age) : null;
        payload.gender = gender || null;
        payload.bloodGroup = bloodGroup || null;
        payload.address = address.trim() || null;
        payload.allergies = allergies.trim() || null;
        payload.emergencyContact = emergencyContact.trim() || null;
      }
      if (user.role === 'DOCTOR') {
        payload.specialization = specialization.trim();
        payload.qualifications = qualifications.trim();
        payload.consultationFee = Number(consultationFee);
        payload.bio = bio.trim();
        payload.timings = {
          workingDays,
          startTime,
          endTime,
          slotDurationMinutes: user.doctor?.timings?.slotDurationMinutes || 30,
          breakStart: user.doctor?.timings?.breakStart || '',
          breakEnd: user.doctor?.timings?.breakEnd || '',
        };
      }

      const res = await api.put<{ user: User }>('/auth/profile', payload);
      setUser(res.data.user);
      localStorage.setItem('medicare_user', JSON.stringify(res.data.user));
      toast.success('Profile updated successfully!');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update profile'));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPassword(true);
    try {
      await api.put('/auth/change-password', {
        currentPassword,
        newPassword,
      });
      toast.success('Password changed successfully!');
      setCurrentPassword('');
      setNewPassword('');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to change password'));
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <DashboardLayout
      title="Profile & Settings"
      subtitle={`Manage your ${user.role.toLowerCase()} account information and security`}
    >
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="p-6 lg:col-span-7">
          <h2 className="text-base font-bold text-slate-900">
            Account & Role Details
          </h2>
          <form onSubmit={handleSaveProfile} className="mt-4 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Full Name *
                </label>
                <Input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Mobile Number (10 digits) *
                </label>
                <Input
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Email Address (Read-only)
              </label>
              <Input disabled value={user.email} />
            </div>

            {user.role === 'PATIENT' && (
              <>
                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Age
                    </label>
                    <Input
                      type="number"
                      min={0}
                      max={130}
                      value={age}
                      onChange={(e) => setAge(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Gender
                    </label>
                    <Select
                      value={gender}
                      onChange={(e) => setGender(e.target.value)}
                    >
                      <option value="">Select</option>
                      <option value="Female">Female</option>
                      <option value="Male">Male</option>
                      <option value="Other">Other</option>
                    </Select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Blood Group
                    </label>
                    <Input
                      value={bloodGroup}
                      onChange={(e) => setBloodGroup(e.target.value)}
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Address
                  </label>
                  <Input
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Known Allergies
                    </label>
                    <Input
                      value={allergies}
                      onChange={(e) => setAllergies(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Emergency Contact
                    </label>
                    <Input
                      value={emergencyContact}
                      onChange={(e) => setEmergencyContact(e.target.value)}
                    />
                  </div>
                </div>
              </>
            )}

            {user.role === 'DOCTOR' && (
              <>
                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Specialization
                    </label>
                    <Input
                      value={specialization}
                      onChange={(e) => setSpecialization(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Qualifications
                    </label>
                    <Input
                      value={qualifications}
                      onChange={(e) => setQualifications(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Consultation Fee (₹)
                    </label>
                    <Input
                      type="number"
                      min={0}
                      value={consultationFee}
                      onChange={(e) => setConsultationFee(e.target.value)}
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Start Time
                    </label>
                    <Input
                      type="time"
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      End Time
                    </label>
                    <Input
                      type="time"
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-700">
                    Working Days
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {ALL_DAYS.map((day) => {
                      const active = workingDays.includes(day);
                      return (
                        <button
                          key={day}
                          type="button"
                          onClick={() => toggleDay(day)}
                          className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                            active
                              ? 'bg-teal-800 text-white'
                              : 'border border-slate-200 bg-white text-slate-600'
                          }`}
                        >
                          {day}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Bio
                  </label>
                  <Textarea
                    rows={3}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                  />
                </div>
              </>
            )}

            <Button type="submit" disabled={savingProfile}>
              {savingProfile ? 'Saving...' : 'Save Changes'}
            </Button>
          </form>
        </Card>

        <Card className="p-6 lg:col-span-5">
          <h2 className="text-base font-bold text-slate-900">Change Password</h2>
          <p className="mt-1 text-xs text-slate-500">
            Update your login credentials securely
          </p>
          <form onSubmit={handleChangePassword} className="mt-4 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Current Password *
              </label>
              <Input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                New Password (min 6 chars) *
              </label>
              <Input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>
            <Button type="submit" variant="secondary" disabled={savingPassword}>
              {savingPassword ? 'Updating...' : 'Update Password'}
            </Button>
          </form>
        </Card>
      </div>
    </DashboardLayout>
  );
}
