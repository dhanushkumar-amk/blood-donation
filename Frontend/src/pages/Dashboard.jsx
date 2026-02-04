import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Droplets, Heart, History, MapPin, Search,
  Settings, LogOut, Plus, AlertCircle, CheckCircle, Clock, ArrowRight
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import api from '../services/api';

const Dashboard = () => {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-gray-100 hidden md:flex flex-col fixed h-full">
        <div className="p-8 flex items-center gap-2">
          <Droplets className="text-emerald-600 w-8 h-8 fill-current" />
          <span className="text-xl font-bold text-emerald-600">BloodLife</span>
        </div>

        <nav className="flex-1 px-4 py-4 space-y-2">
          <NavItem icon={Search} label="Find Blood" active={activeTab === 'overview'} onClick={() => setActiveTab('overview')} />
          <NavItem icon={Clock} label="My Bookings" active={activeTab === 'bookings'} onClick={() => setActiveTab('bookings')} />
          <NavItem icon={History} label="History" active={activeTab === 'history'} onClick={() => setActiveTab('history')} />
          {user?.role === 'hospital' && (
            <>
              <div className="pt-4 pb-2 px-4 text-xs font-bold text-gray-400 uppercase tracking-widest">Hospital Tools</div>
              <NavItem icon={Plus} label="New SOS Request" active={activeTab === 'new-request'} onClick={() => setActiveTab('new-request')} />
              <NavItem icon={AlertCircle} label="Active Requests" active={activeTab === 'active-requests'} onClick={() => setActiveTab('active-requests')} />
              <NavItem icon={CheckCircle} label="Verify Donations" active={activeTab === 'verify'} onClick={() => setActiveTab('verify')} />
            </>
          )}
        </nav>

        <div className="p-4 border-t border-gray-50">
          <button
            onClick={logout}
            className="w-full flex items-center gap-3 px-4 py-3 text-gray-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-xl transition-all"
          >
            <LogOut className="w-5 h-5" /> Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 md:ml-64 p-8">
        <header className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Welcome, {user?.name}</h1>
            <p className="text-gray-500 text-sm">{user?.role === 'donor' ? 'Ready to save a life today?' : 'Managing hospital requests'}</p>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden sm:flex flex-col items-end">
              <span className="text-sm font-bold text-gray-900">{user?.role === 'donor' ? `${user?.reward_points || 0} Points` : 'Stock Active'}</span>
              <span className="text-xs text-gray-500">{user?.city}</span>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-600 font-bold border border-emerald-200">
              {user?.name?.[0]}
            </div>
          </div>
        </header>

        {user?.role === 'donor' ? <DonorContent activeTab={activeTab} /> : <HospitalContent activeTab={activeTab} />}
      </main>
    </div>
  );
};

// Sub-components
const NavItem = ({ icon: Icon, label, active, onClick }) => (
  <button
    onClick={onClick}
    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
      active ? 'bg-emerald-50 text-emerald-600 font-bold' : 'text-gray-500 hover:bg-gray-50'
    }`}
  >
    <Icon className="w-5 h-5" /> {label}
  </button>
);

const DonorContent = ({ activeTab }) => {
  const [requests, setRequests] = useState([]);
  const [history, setHistory] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState(null);

  useEffect(() => {
    if (activeTab === 'overview') fetchRequests();
    if (activeTab === 'bookings') fetchMyBookings();
    if (activeTab === 'history') fetchHistory();
  }, [activeTab]);

  const fetchRequests = async () => {
    setLoading(true);
    try {
      const res = await api.get('/requests');
      setRequests(res.data.data.requests);
    } catch (error) {
      console.error('Fetch requests failed', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchMyBookings = async () => {
    setLoading(true);
    try {
      const res = await api.get('/bookings/my');
      setBookings(res.data.data.bookings);
    } catch (error) {
      console.error('Fetch bookings failed', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const res = await api.get('/donations/my-history');
      setHistory(res.data.data.donations);
    } catch (error) {
      console.error('Fetch history failed', error);
    } finally {
      setLoading(false);
    }
  };

  if (activeTab === 'overview') {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-emerald-600 p-6 rounded-2xl text-white shadow-xl shadow-emerald-100 flex items-center justify-between">
            <div>
              <p className="text-emerald-100 text-sm font-medium">SOS Alerts Near You</p>
              <h3 className="text-3xl font-bold">{requests.length}</h3>
            </div>
            <div className="bg-white/20 p-3 rounded-xl"><MapPin /></div>
          </div>
          <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm font-medium">Impact Points</p>
              <h3 className="text-3xl font-bold text-gray-900">250</h3>
            </div>
            <div className="bg-emerald-50 p-3 rounded-xl text-emerald-600"><Heart className="fill-current" /></div>
          </div>
        </div>

        <h2 className="text-xl font-bold text-gray-900 mt-12 flex items-center gap-2">
          <AlertCircle className="text-emerald-500" /> Nearby Urgent Requests
        </h2>

        {loading ? <p className="animate-pulse text-emerald-600">Searching for live alerts...</p> : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {requests.map(req => (
              <motion.div
                key={req.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white p-6 rounded-2xl border border-gray-100 hover:border-emerald-200 transition-all shadow-sm group"
              >
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-widest ${
                      req.urgency === 'critical' ? 'bg-red-100 text-red-600' : 'bg-emerald-100 text-emerald-600'
                    }`}>
                      {req.urgency}
                    </span>
                    <h4 className="text-lg font-bold text-gray-900 mt-2">{req.hospital_name}</h4>
                    <p className="text-gray-500 text-sm flex items-center gap-1"><MapPin className="w-3 h-3" /> {req.city}</p>
                  </div>
                  <div className="bg-emerald-50 text-emerald-600 w-12 h-12 rounded-xl flex items-center justify-center font-bold text-xl border border-emerald-100">
                    {req.blood_group}
                  </div>
                </div>
                <div className="flex items-center justify-between pt-4 border-t border-gray-50">
                   <p className="text-xs text-gray-400 italic">Looking for {req.units_needed} units</p>
                   <button
                    onClick={() => setSelectedRequest(req)}
                    className="px-5 py-2 bg-gray-900 text-white rounded-lg text-sm font-bold hover:bg-emerald-600 transition-colors"
                   >
                     Book My Slot
                   </button>
                </div>
              </motion.div>
            ))}
            {requests.length === 0 && <p className="text-gray-400 col-span-2 text-center py-12 bg-white rounded-2xl border border-dashed border-gray-200">No active SOS alerts in your region. You're set!</p>}
          </div>
        )}

        {selectedRequest && <BookingModal request={selectedRequest} onClose={() => setSelectedRequest(null)} />}
      </div>
    );
  }

  if (activeTab === 'bookings') {
    return (
      <div className="space-y-6">
        <h2 className="text-xl font-bold text-gray-900">Your Scheduled Donations</h2>
        <div className="grid grid-cols-1 gap-4">
          {bookings.map(book => (
            <div key={book.id} className="bg-white p-6 rounded-2xl border border-emerald-100 shadow-sm flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-emerald-100 rounded-xl flex items-center justify-center text-emerald-600">
                   <Clock className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="font-bold text-gray-900">{book.hospital_name}</h4>
                  <p className="text-sm text-gray-500">{new Date(book.start_time).toLocaleString()}</p>
                </div>
              </div>
              <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${
                book.status === 'completed' ? 'bg-emerald-600 text-white' : book.status === 'confirmed' ? 'bg-emerald-100 text-emerald-600' : 'bg-gray-100 text-gray-600'
              }`}>
                {book.status}
              </span>
            </div>
          ))}
          {bookings.length === 0 && <p className="text-gray-500 italic p-12 text-center bg-white rounded-3xl border border-dashed border-gray-200">No upcoming donations scheduled.</p>}
        </div>
      </div>
    );
  }

  if (activeTab === 'history') {
    return (
      <div className="space-y-6">
        <h2 className="text-xl font-bold text-gray-900">Your Impact Journey</h2>
        <div className="grid grid-cols-1 gap-4">
           {history.map(item => (
              <div key={item.id} className="bg-white p-6 rounded-3xl border border-gray-100 flex items-center justify-between">
                <div className="flex items-center gap-4">
                   <div className="w-12 h-12 bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-600">
                      <Heart className="w-6 h-6 fill-emerald-600" />
                   </div>
                   <div>
                      <h4 className="font-bold text-gray-900">{item.hospital_name || 'Direct Donation'}</h4>
                      <p className="text-sm text-gray-500">{new Date(item.donation_date).toLocaleDateString()} • {item.units_donated} Unit</p>
                   </div>
                </div>
                <div className="text-right">
                   <span className="text-xs font-black text-emerald-600 tracking-tighter bg-emerald-50 px-2 py-1 rounded-md border border-emerald-100">+50 PTS</span>
                </div>
              </div>
           ))}
           {history.length === 0 && <p className="text-gray-400 text-center p-12 bg-white rounded-3xl border border-dashed border-gray-200">No donation history recorded yet. Your journey begins here.</p>}
        </div>
      </div>
    );
  }

  return <div className="p-12 text-center text-gray-400">Section coming soon...</div>;
};

const BookingModal = ({ request, onClose }) => {
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchSlots = async () => {
      setLoading(true);
      try {
        const res = await api.get(`/bookings/slots/${request.id}`);
        setSlots(res.data.data.slots);
      } catch (error) {
        console.error('Fetch slots failed', error);
      } finally {
        setLoading(false);
      }
    };
    fetchSlots();
  }, [request]);

  const handleBook = async (slotId) => {
    try {
      await api.post('/bookings', { slot_id: slotId });
      alert('Successful! You have booked your donation slot. Please arrive on time.');
      onClose();
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to book slot');
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden"
      >
        <div className="bg-emerald-600 p-8 text-white relative">
           <Droplets className="absolute right-8 top-8 w-12 h-12 opacity-20" />
           <h3 className="text-2xl font-bold mb-1">Schedule Donation</h3>
           <p className="text-emerald-100 text-sm">at {request.hospital_name}</p>
        </div>

        <div className="p-8">
          <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4">Available Slots (Next 2 Hours)</p>
          <div className="space-y-3">
             {loading ? <p className="text-gray-400 italic">Loading slots...</p> : slots.map(slot => (
               <button
                key={slot.id}
                onClick={() => handleBook(slot.id)}
                className="w-full p-4 border border-gray-100 rounded-2xl flex items-center justify-between hover:border-emerald-500 hover:bg-emerald-50 transition-all group"
               >
                 <div className="text-left">
                   <p className="font-bold text-gray-900 group-hover:text-emerald-600">
                    {new Date(slot.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                   </p>
                   <p className="text-xs text-gray-400">Limited Capacity</p>
                 </div>
                 <ArrowRight className="w-5 h-5 text-gray-300 group-hover:text-emerald-600 group-hover:translate-x-1 transition-all" />
               </button>
             ))}
             {!loading && slots.length === 0 && <p className="text-gray-400 italic">No slots currently available for this request.</p>}
          </div>

          <button onClick={onClose} className="w-full mt-6 py-4 text-gray-400 font-bold hover:text-gray-600 transition-colors">
            Cancel
          </button>
        </div>
      </motion.div>
    </div>
  );
};

const HospitalContent = ({ activeTab }) => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [formData, setFormData] = useState({
    blood_group: 'O+',
    units_needed: 1,
    urgency: 'routine',
    contact_number: '',
    additional_info: ''
  });

  const { user } = useAuth();

  useEffect(() => {
    fetchMyRequests();
  }, [activeTab]);

  const fetchMyRequests = async () => {
    setLoading(true);
    try {
      const res = await api.get('/requests/my');
      setRequests(res.data.data.requests);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateRequest = async (e) => {
    e.preventDefault();
    setIsCreating(true);
    try {
      const payload = {
        ...formData,
        hospital_name: user.name,
        hospital_address: user.address,
        city: user.city,
        state: user.state,
        latitude: user.latitude,
        longitude: user.longitude
      };
      await api.post('/requests', payload);
      setFormData({ blood_group: 'O+', units_needed: 1, urgency: 'routine', contact_number: '', additional_info: '' });
      fetchMyRequests();
      alert('SOS Request created and compatible donors notified!');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to create request');
    } finally {
      setIsCreating(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this SOS request?')) return;
    try {
      await api.delete(`/requests/${id}`);
      fetchMyRequests();
    } catch (error) {
      alert('Failed to delete request');
    }
  };

  if (activeTab === 'new-request') {
    return (
      <div className="max-w-2xl mx-auto bg-white p-8 rounded-3xl border border-gray-100 shadow-xl shadow-gray-100/50">
        <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
          <Plus className="text-emerald-500" /> Create New SOS Call
        </h2>
        <form onSubmit={handleCreateRequest} className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Blood Group Needed</label>
              <select
                value={formData.blood_group}
                onChange={(e) => setFormData({...formData, blood_group: e.target.value})}
                className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500 font-bold"
              >
                {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Units Required</label>
              <input
                type="number" min="1"
                value={formData.units_needed}
                onChange={(e) => setFormData({...formData, units_needed: e.target.value})}
                className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">Urgency Level</label>
            <div className="flex gap-4">
              {['routine', 'urgent', 'critical'].map(level => (
                <button
                  key={level} type="button"
                  onClick={() => setFormData({...formData, urgency: level})}
                  className={`flex-1 py-3 rounded-xl text-sm font-bold capitalize transition-all border ${
                    formData.urgency === level
                    ? 'bg-emerald-600 border-emerald-600 text-white shadow-lg'
                    : 'bg-white border-gray-100 text-gray-500 hover:bg-gray-50'
                  }`}
                >
                  {level}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">Emergency Contact</label>
            <input
              type="text" required
              value={formData.contact_number}
              onChange={(e) => setFormData({...formData, contact_number: e.target.value})}
              placeholder="Primary POC Number"
              className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">Additional Instructions</label>
            <textarea
              value={formData.additional_info}
              onChange={(e) => setFormData({...formData, additional_info: e.target.value})}
              placeholder="Patient details or specific hospital wing..."
              className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500 min-h-[100px]"
            />
          </div>

          <button
            type="submit"
            disabled={isCreating}
            className="w-full py-4 bg-emerald-600 text-white rounded-xl font-bold text-lg hover:bg-emerald-700 transition-all shadow-xl shadow-emerald-100 disabled:opacity-50"
          >
            {isCreating ? 'Broadcasting SOS...' : 'BroadCast SOS Now'}
          </button>
        </form>
      </div>
    );
  }

  if (activeTab === 'verify') {
    return <VerifyDonations />;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold text-gray-900">Active SOS Broadcasts</h2>
        <div className="flex bg-emerald-100 text-emerald-700 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-widest animate-pulse">
          Monitoring Active
        </div>
      </div>

      {loading ? <p>Loading requests...</p> : (
        <div className="grid grid-cols-1 gap-4">
          {requests.length === 0 && (
            <div className="bg-white p-12 text-center rounded-3xl border border-dashed border-gray-200">
               <AlertCircle className="w-12 h-12 text-gray-300 mx-auto mb-4" />
               <p className="text-gray-500 font-medium">No active SOS calls found for your hospital.</p>
            </div>
          )}
          {requests.map(req => (
            <div key={req.id} className="bg-white p-6 rounded-2xl border border-gray-100 flex items-center justify-between shadow-sm">
              <div className="flex items-center gap-6">
                <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 flex flex-col items-center justify-center border border-emerald-100">
                  <span className="text-xs font-bold leading-none">TYPE</span>
                  <span className="text-2xl font-black">{req.blood_group}</span>
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-tighter ${
                      req.urgency === 'critical' ? 'bg-red-100 text-red-600' : 'bg-emerald-100 text-emerald-600'
                    }`}>
                      {req.urgency}
                    </span>
                    <span className="text-xs text-gray-400 font-medium">Posted {new Date(req.created_at).toLocaleDateString()}</span>
                  </div>
                  <h4 className="font-bold text-gray-900">{req.units_needed} Units Required</h4>
                  <p className="text-sm text-gray-500">{req.city}, {req.state}</p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="text-right hidden sm:block">
                  <p className="text-xs font-bold text-emerald-600 uppercase">Donors Match</p>
                  <p className="text-xl font-bold text-gray-900">12 Nearby</p>
                </div>
                <button
                  onClick={() => handleDelete(req.id)}
                  className="p-3 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"
                >
                  <LogOut className="w-5 h-5 rotate-180" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const VerifyDonations = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchActiveBookings();
  }, []);

  const fetchActiveBookings = async () => {
    setLoading(true);
    try {
      // For demo, we'll fetch all bookings and filter confirmed ones
      const res = await api.get('/bookings/my');
      setBookings(res.data.data.bookings.filter(b => b.status === 'confirmed'));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (bookingId, userId) => {
    try {
      await api.post('/donations/verify', { booking_id: bookingId, donor_id: userId });
      alert('Verification successful! Stock updated and donor awarded points.');
      fetchActiveBookings();
    } catch (error) {
      alert('Verification failed. Make sure the backend endpoint /donations/verify exists.');
    }
  };

  return (
    <div className="space-y-6">
       <div className="flex justify-between items-center">
         <h2 className="text-xl font-bold text-gray-900">Verify Donor Appointments</h2>
         <span className="text-xs bg-emerald-100 text-emerald-700 px-3 py-1 rounded-full font-bold">LIVE QUEUE</span>
       </div>

       {loading ? <p>Loading appointments...</p> : (
         <div className="grid grid-cols-1 gap-4">
            {bookings.map(book => (
              <div key={book.id} className="bg-white p-6 rounded-3xl border border-gray-100 flex items-center justify-between shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-center gap-5">
                  <div className="w-14 h-14 bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-600 border border-emerald-100">
                    <CheckCircle className="w-7 h-7" />
                  </div>
                  <div>
                    <h4 className="font-bold text-gray-900 text-lg">{book.donor_name || 'Donor #'+book.user_id}</h4>
                    <p className="text-sm text-gray-500 flex items-center gap-1">
                      <Clock className="w-3 h-3" /> Scheduled for {new Date(book.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => handleVerify(book.id, book.user_id)}
                  className="px-8 py-3 bg-gray-900 text-white rounded-xl font-bold hover:bg-emerald-600 transition-all shadow-lg active:scale-95"
                >
                  Verify Now
                </button>
              </div>
            ))}
            {bookings.length === 0 && (
              <div className="text-center p-12 bg-white rounded-3xl border border-dashed border-gray-200">
                <Clock className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500 font-medium">No verified appointments in the queue.</p>
              </div>
            )}
         </div>
       )}
    </div>
  );
};

export default Dashboard;
