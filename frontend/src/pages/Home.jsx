import React, { useEffect, useRef, useState, useContext } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import axios from 'axios';
import 'remixicon/fonts/remixicon.css';
import LocationSearchPanel from '../components/LocationSearchPanel';
import VehiclePanel from '../components/VehiclePanel';
import ConfirmRide from '../components/ConfirmRide';
import LookingForDriver from '../components/LookingForDriver';
import WaitingForDriver from '../components/WaitingForDriver';
import { SocketContext } from '../context/SocketContext';
import { UserDataContext } from '../context/UserContext';
import { useNavigate, useLocation } from 'react-router-dom';
import LiveTracking from '../components/LiveTracking';

const Home = () => {
  const [pickup, setPickup] = useState('');
  const [destination, setDestination] = useState('');
  const [panelOpen, setPanelOpen] = useState(false);
  const vehiclePanelRef = useRef(null);
  const confirmRidePanelRef = useRef(null);
  const vehicleFoundRef = useRef(null);
  const waitingForDriverRef = useRef(null);
  const panelRef = useRef(null);
  const panelCloseRef = useRef(null);
  const [vehiclePanel, setVehiclePanel] = useState(false);
  const [confirmRidePanel, setConfirmRidePanel] = useState(false);
  const [vehicleFound, setVehicleFound] = useState(false);
  const [waitingForDriver, setWaitingForDriver] = useState(false);
  const [pickupSuggestions, setPickupSuggestions] = useState([]);
  const [destinationSuggestions, setDestinationSuggestions] = useState([]);
  const [activeField, setActiveField] = useState(null);
  const [fare, setFare] = useState({});
  const [vehicleType, setVehicleType] = useState(null);
  const [ride, setRide] = useState(null);
  const [bookerPhone, setBookerPhone] = useState('');
  const [riderPhone, setRiderPhone] = useState('');

  const navigate = useNavigate();
  const location = useLocation();

  const { socket } = useContext(SocketContext);
  const { user } = useContext(UserDataContext);

  useEffect(() => {
    socket.emit('join', { userType: 'user', userId: user._id });
  }, [user]);

  socket.on('ride-confirmed', (ride) => {
    setVehicleFound(false);
    setWaitingForDriver(true);
    setRide(ride);
  });

  socket.on('ride-started', (ride) => {
    setWaitingForDriver(false);
    navigate('/riding', { state: { ride } });
  });

  // If navigated from PlanRide
  useEffect(() => {
    const state = location.state;
    if (state && state.fromPlan) {
      const plannedPickup = state.pickup || '';
      const plannedDestination = state.destination || '';
      if (plannedPickup) setPickup(plannedPickup);
      if (plannedDestination) setDestination(plannedDestination);
      if (state.bookerPhone) setBookerPhone(state.bookerPhone);
      if (state.riderPhone) setRiderPhone(state.riderPhone);

      async function openVehiclePanelWithFare() {
        try {
          const response = await axios.get(
            `${import.meta.env.VITE_BASE_URL}/rides/get-fare`,
            {
              params: { pickup: plannedPickup, destination: plannedDestination },
              headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
            }
          );
          setFare(response.data);
        } catch (e) {}
        setPanelOpen(false);
        setVehiclePanel(true);
      }
      openVehiclePanelWithFare();
    }
  }, []);

  const handlePickupChange = async (e) => {
    setPickup(e.target.value);
    try {
      const response = await axios.get(
        `${import.meta.env.VITE_BASE_URL}/maps/get-suggestions`,
        {
          params: { input: e.target.value },
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
        }
      );
      setPickupSuggestions(response.data);
    } catch {}
  };

  const handleDestinationChange = async (e) => {
    setDestination(e.target.value);
    try {
      const response = await axios.get(
        `${import.meta.env.VITE_BASE_URL}/maps/get-suggestions`,
        {
          params: { input: e.target.value },
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
        }
      );
      setDestinationSuggestions(response.data);
    } catch {}
  };

  const submitHandler = (e) => e.preventDefault();

  // ✅ UI Animations
  useGSAP(() => {
    gsap.to(panelRef.current, {
      height: panelOpen ? '70%' : '0%',
      padding: panelOpen ? 24 : 0,
    });
    gsap.to(panelCloseRef.current, { opacity: panelOpen ? 1 : 0 });
  }, [panelOpen]);

  useGSAP(() => {
    gsap.to(vehiclePanelRef.current, {
      transform: vehiclePanel ? 'translateY(0)' : 'translateY(100%)',
    });
  }, [vehiclePanel]);

  useGSAP(() => {
    gsap.to(confirmRidePanelRef.current, {
      transform: confirmRidePanel ? 'translateY(0)' : 'translateY(100%)',
    });
  }, [confirmRidePanel]);

  useGSAP(() => {
    gsap.to(vehicleFoundRef.current, {
      transform: vehicleFound ? 'translateY(0)' : 'translateY(100%)',
    });
  }, [vehicleFound]);

  useGSAP(() => {
    gsap.to(waitingForDriverRef.current, {
      transform: waitingForDriver ? 'translateY(0)' : 'translateY(100%)',
    });
  }, [waitingForDriver]);

  async function findTrip() {
    navigate('/plan-ride', { state: { pickup, destination } });
  }

  async function createRide() {
    await axios.post(
      `${import.meta.env.VITE_BASE_URL}/rides/create`,
      { pickup, destination, vehicleType, bookerPhone, riderPhone },
      { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
    );
  }

  const [scheduledBanner, setScheduledBanner] = useState(false);
  useEffect(() => {
    const state = location.state;
    if (state && state.fromSchedule) {
      setScheduledBanner(true);
      const t = setTimeout(() => setScheduledBanner(false), 4000);
      return () => clearTimeout(t);
    }
  }, [location.state]);

  return (
    <div className="h-screen relative overflow-hidden bg-gray-50">
      {/* Logo */}
      <img
        className="w-20 absolute left-6 top-6 drop-shadow-md"
        src="https://upload.wikimedia.org/wikipedia/commons/c/cc/Uber_logo_2018.png"
        alt=""
      />

      {/* Map Section */}
      <div className="h-screen w-screen">
        <LiveTracking />
      </div>

      {/* Panels */}
      <div className="flex flex-col justify-end h-screen absolute top-0 w-full">
        {scheduledBanner && (
          <div className="mx-6 mb-3 p-3 bg-green-600 text-white rounded-lg text-center font-semibold shadow-lg">
            ✅ Ride scheduled and confirmed
          </div>
        )}

        {/* Trip Search Card */}
        <div className="h-[30%] p-6 bg-white relative rounded-t-3xl shadow-xl border border-gray-200">
          <h5
            ref={panelCloseRef}
            onClick={() => setPanelOpen(false)}
            className="absolute opacity-0 right-6 top-6 text-2xl cursor-pointer text-gray-500 hover:text-black"
          >
            <i className="ri-arrow-down-wide-line"></i>
          </h5>
          <h4 className="text-2xl font-bold mb-4 text-gray-800">Find a trip</h4>

          <form onSubmit={submitHandler} className="space-y-3">
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">
                <i className="ri-map-pin-fill"></i>
              </span>
              <input
                onClick={() => {
                  setPanelOpen(true);
                  setActiveField('pickup');
                }}
                value={pickup}
                onChange={handlePickupChange}
                className="bg-gray-100 pl-10 pr-4 py-3 text-lg rounded-lg w-full focus:outline-none focus:ring-2 focus:ring-purple-500"
                type="text"
                placeholder="Add a pick-up location"
              />
            </div>

            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">
                <i className="ri-map-pin-2-fill"></i>
              </span>
              <input
                onClick={() => {
                  setPanelOpen(true);
                  setActiveField('destination');
                }}
                value={destination}
                onChange={handleDestinationChange}
                className="bg-gray-100 pl-10 pr-4 py-3 text-lg rounded-lg w-full focus:outline-none focus:ring-2 focus:ring-purple-500"
                type="text"
                placeholder="Enter your destination"
              />
            </div>

            <button
              onClick={findTrip}
              className="bg-gradient-to-r from-purple-600 to-purple-500 text-white px-4 py-3 rounded-lg w-full font-semibold shadow-md hover:from-purple-700 hover:to-purple-600 transition"
            >
              Find Trip
            </button>
          </form>
        </div>

        {/* Suggestions Panel */}
        <div ref={panelRef} className="bg-white h-0 rounded-t-3xl shadow-lg">
          <LocationSearchPanel
            suggestions={activeField === 'pickup' ? pickupSuggestions : destinationSuggestions}
            setPanelOpen={setPanelOpen}
            setVehiclePanel={setVehiclePanel}
            setPickup={setPickup}
            setDestination={setDestination}
            activeField={activeField}
          />
        </div>
      </div>

      {/* Bottom Panels */}
      <div ref={vehiclePanelRef} className="fixed w-full z-0 bottom-0 translate-y-full bg-white px-3 py-10 pt-12 rounded-t-3xl shadow-lg">
        <VehiclePanel selectVehicle={setVehicleType} fare={fare} setConfirmRidePanel={setConfirmRidePanel} setVehiclePanel={setVehiclePanel} />
      </div>

      <div ref={confirmRidePanelRef} className="fixed w-full z-50 bottom-0 translate-y-full bg-white px-3 py-6 pt-12 shadow-lg h-[70vh] rounded-t-3xl">
        <ConfirmRide createRide={createRide} pickup={pickup} destination={destination} fare={fare} vehicleType={vehicleType} setConfirmRidePanel={setConfirmRidePanel} setVehicleFound={setVehicleFound} />
      </div>

      <div ref={vehicleFoundRef} className="fixed w-full z-50 bottom-0 translate-y-full bg-white px-3 py-6 pt-12 shadow-lg h-[70vh] rounded-t-3xl">
        <LookingForDriver createRide={createRide} pickup={pickup} destination={destination} fare={fare} vehicleType={vehicleType} setVehicleFound={setVehicleFound} />
      </div>

      <div ref={waitingForDriverRef} className="fixed w-full z-50 bottom-0 translate-y-full bg-white px-3 py-6 pt-12 shadow-lg h-[70vh] rounded-t-3xl">
        <WaitingForDriver ride={ride} setVehicleFound={setVehicleFound} setWaitingForDriver={setWaitingForDriver} waitingForDriver={waitingForDriver} />
      </div>
    </div>
  );
};

export default Home;
