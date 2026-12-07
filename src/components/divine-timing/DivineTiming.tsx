'use client';

import { useState, useEffect, useCallback } from 'react';
import { useLanguage } from '../../contexts/LanguageContext';
import { calculateAccuratePlanetaryHours, getCurrentPlanetaryHour } from '../../utils/planetaryHours';
import { AccuratePlanetaryHour, Element } from '../../types/planetary';
import { EnergyCard } from './EnergyCard';
import { PurposeSelector } from './PurposeSelector';
import { TimelineView } from './TimelineView';
import { DhikrCard } from './DhikrCard';
import { RestDayView } from './RestDayView';
import { DivineNameCard } from './spiritual/DivineNameCard';
import { QuranicVerseDisplay } from './spiritual/QuranicVerseDisplay';
import { DisclaimerModal } from './DisclaimerModal';
import { getPlanetarySpirituality } from '../../constants/planetarySpirituality';
import { MapPin, RefreshCw, Loader2, Calendar } from 'lucide-react';
// Phase 2: Prayer, Lunar Mansions, Personal Alignment
import PrayerTimeIntegration from './prayer/PrayerTimeIntegration';
import LunarMansionDisplay from './lunar/LunarMansionDisplay';
import { ManzilOfTodayCard } from '../planetary/ManzilOfTodayCard';
import AlignmentScoreDisplay from './alignment/AlignmentScoreDisplay';
import { calculatePersonalHadad } from '../../lib/hadadAlignment';
// Phase 3: Educational Content
import LearningCenter from './education/LearningCenter';
import PlanetGuidePanel from './education/PlanetGuidePanel';
import Glossary from './education/Glossary';
import EnergyFlowChart from './education/EnergyFlowChart';
import AIChat from '../AIChat';

interface DivinTimingProps {
  userElement: Element;
  userName?: string;
  birthDate?: string;
  nameTotal?: number; // Hadad Kabir for alignment calculations
}

interface UserLocation {
  latitude: number;
  longitude: number;
  cityName?: string;
  isAccurate: boolean;
}

export function DivineTiming({ userElement, userName, birthDate, nameTotal }: DivinTimingProps) {
  const { t, language } = useLanguage();
  const isFr = language === 'fr';
  
  console.log('DivineTiming rendered with:', { userElement, userName, birthDate, nameTotal });
  
  // State management
  const [location, setLocation] = useState<UserLocation | null>(null);
  const [planetaryHours, setPlanetaryHours] = useState<AccuratePlanetaryHour[]>([]);
  const [currentHour, setCurrentHour] = useState<AccuratePlanetaryHour | null>(null);
  const [isLoadingLocation, setIsLoadingLocation] = useState(true);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [selectedPurpose, setSelectedPurpose] = useState<string | null>(null);
  const [showTimeline, setShowTimeline] = useState(false);
  const [showDhikr, setShowDhikr] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [isRestDay, setIsRestDay] = useState(false);
  const [showDisclaimer, setShowDisclaimer] = useState(false);
  const [disclaimerAccepted, setDisclaimerAccepted] = useState(false);
  // Date picker for future planning
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  // Phase 3: Educational content navigation
  const [educationView, setEducationView] = useState<'none' | 'learning' | 'planets' | 'glossary' | 'energy'>('none');

  // Check if disclaimer has been accepted before and load user preferences
  useEffect(() => {
    const accepted = localStorage.getItem('divineTimingDisclaimerAccepted');
    if (accepted === 'true') {
      setDisclaimerAccepted(true);
    } else {
      setShowDisclaimer(true);
    }

    // Load saved location preference
    const savedLocation = localStorage.getItem('divineTiming_userLocation');
    if (savedLocation) {
      try {
        const parsed = JSON.parse(savedLocation);
        setLocation(parsed);
        setIsLoadingLocation(false);
      } catch {
        // Invalid saved data, request new location
      }
    }
  }, []);

  const handleAcceptDisclaimer = () => {
    localStorage.setItem('divineTimingDisclaimerAccepted', 'true');
    setDisclaimerAccepted(true);
    setShowDisclaimer(false);
  };

  // Request user location with friendly messaging
  const requestLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setLocationError(isFr ? 'Géolocalisation non disponible' : 'Location not available');
      useFallbackLocation();
      return;
    }

    setIsLoadingLocation(true);
    setLocationError(null);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const newLocation: UserLocation = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          isAccurate: true,
        };
        
        // Save location to localStorage for future use
        localStorage.setItem('divineTiming_userLocation', JSON.stringify(newLocation));
        
        // Fetch city name from coordinates using reverse geocoding
        try {
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?lat=${position.coords.latitude}&lon=${position.coords.longitude}&format=json`
          );
          const data = await response.json();
          if (data.address) {
            newLocation.cityName = data.address.city || 
                                   data.address.town || 
                                   data.address.village || 
                                   data.address.state || 
                                   data.address.country || 
                                   (isFr ? 'Position actuelle' : 'Current location');
          }
        } catch (error) {
          console.error('Error fetching city name:', error);
          // Continue without city name
        }
        
        setLocation(newLocation);
        localStorage.setItem('userLocation', JSON.stringify(newLocation));
        setIsLoadingLocation(false);
      },
      (error) => {
        console.error('Location error:', error);
        setLocationError(
          isFr 
            ? 'Impossible d\'obtenir votre position. Utilisation de Makkah par défaut.' 
            : 'Unable to get your location. Using Makkah as default.'
        );
        useFallbackLocation();
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 300000, // 5 minutes cache
      }
    );
  }, [isFr]);

  // Fallback to Makkah coordinates
  const useFallbackLocation = () => {
    const makkahLocation: UserLocation = {
      latitude: 21.4225,
      longitude: 39.8262,
      cityName: 'Makkah',
      isAccurate: false,
    };
    setLocation(makkahLocation);
    setIsLoadingLocation(false);
  };

  // Request location if not loaded from localStorage
  useEffect(() => {
    if (!location && isLoadingLocation) {
      requestLocation();
    }
  }, [location, isLoadingLocation, requestLocation]);

  // Calculate planetary hours when location or selected date changes
  useEffect(() => {
    if (!location) return;

    const updatePlanetaryHours = () => {
      const now = new Date();
      // Use selected date if different from today, otherwise use current time
      const calculationDate = selectedDate.toDateString() === now.toDateString() 
        ? now 
        : new Date(new Date(selectedDate).setHours(12, 0, 0, 0)); // midday: the picked day's own planetary day
      
      const hours = calculateAccuratePlanetaryHours(
        calculationDate,
        location.latitude,
        location.longitude
      );
      setPlanetaryHours(hours);
      
      const current = getCurrentPlanetaryHour(hours);
      setCurrentHour(current);
      setCurrentTime(now);

      // Disable rest day detection for now - show full interface
      // Check if it's a rest day (>70% weak alignment hours)
      // if (hours.length > 0) {
      //   const weakHours = hours.filter(h => {
      //     const alignment = calculateAlignment(userElement, h.planet.element);
      //     return alignment.quality === 'weak' || alignment.quality === 'neutral';
      //   });
      //   setIsRestDay(weakHours.length / hours.length > 0.7);
      // }
      setIsRestDay(false); // Always show main interface
    };

    updatePlanetaryHours();

    // Auto-refresh every minute (only if viewing today)
    const now = new Date();
    if (selectedDate.toDateString() === now.toDateString()) {
      const interval = setInterval(updatePlanetaryHours, 60000);
      return () => clearInterval(interval);
    }
  }, [location, userElement, selectedDate]);

  // Calculate element alignment
  const calculateAlignment = (userEl: Element, hourEl: Element) => {
    // hourEl is already lowercase from PlanetInfo, no mapping needed
    
    // Strong compatibility (same element)
    if (userEl === hourEl) {
      return {
        quality: 'strong' as const,
        qualityArabic: 'قوي',
        harmonyScore: 100,
        color: '#10b981', // green
        description: isFr ? 'Excellente - Temps Parfait!' : 'Excellent - Perfect Time!',
      };
    }
    
    // Compatible pairs (Fire-Air, Water-Earth)
    if (
      (userEl === 'fire' && hourEl === 'air') ||
      (userEl === 'air' && hourEl === 'fire') ||
      (userEl === 'water' && hourEl === 'earth') ||
      (userEl === 'earth' && hourEl === 'water')
    ) {
      return {
        quality: 'moderate' as const,
        qualityArabic: 'متوسط',
        harmonyScore: 75,
        color: '#3b82f6', // blue
        description: isFr ? 'Bonne - Bon Temps' : 'Good - Good Time',
      };
    }
    
    // Neutral
    if (
      (userEl === 'fire' && hourEl === 'earth') ||
      (userEl === 'earth' && hourEl === 'fire') ||
      (userEl === 'air' && hourEl === 'water') ||
      (userEl === 'water' && hourEl === 'air')
    ) {
      return {
        quality: 'neutral' as const,
        qualityArabic: 'محايد',
        harmonyScore: 50,
        color: '#eab308', // yellow
        description: isFr ? 'Neutre - Soyez Prudent' : 'Neutral - Be Mindful',
      };
    }
    
    // Weak (opposing elements: Fire-Water, Air-Earth)
    return {
      quality: 'weak' as const,
      qualityArabic: 'ضعيف',
      harmonyScore: 25,
      color: '#f97316', // orange
      description: isFr ? 'Faible - Temps de Repos' : 'Low - Time to Rest',
    };
  };

  // Loading state
  if (isLoadingLocation) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] p-8">
        <Loader2 className="w-12 h-12 text-amber-500 animate-spin mb-4" />
        <p className="text-lg text-slate-700 dark:text-slate-300">
          {isFr ? 'Obtention de votre position...' : 'Getting your location...'}
        </p>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
          {isFr 
            ? 'Cela nous aide à calculer les heures planétaires précises' 
            : 'This helps us calculate accurate planetary hours'}
        </p>
      </div>
    );
  }

  // Rest day special view
  if (isRestDay) {
    return (
      <RestDayView
        userElement={userElement}
        hours={planetaryHours}
        nextGoodHour={planetaryHours.find(h => {
          const alignment = calculateAlignment(userElement, h.planet.element);
          return alignment.harmonyScore >= 70;
        }) || null}
      />
    );
  }

  // Timeline modal overlay
  if (showTimeline) {
    return (
      <TimelineView
        hours={planetaryHours}
        userElement={userElement}
        currentHour={currentHour}
        onClose={() => setShowTimeline(false)}
      />
    );
  }

  // Dhikr modal overlay
  if (showDhikr && currentHour) {
    return (
      <DhikrCard
        planetName={currentHour.planet.name}
        planetElement={currentHour.planet.element}
        planetNameArabic={currentHour.planet.nameArabic}
        onClose={() => setShowDhikr(false)}
      />
    );
  }

  // Phase 3: Educational Content Views
  if (educationView === 'learning') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 dark:from-gray-900 dark:via-purple-900 dark:to-gray-900">
        <div className="max-w-7xl mx-auto p-6">
          <button
            onClick={() => setEducationView('none')}
            className="mb-6 px-6 py-3 bg-white dark:bg-gray-800 text-gray-900 dark:text-white rounded-lg shadow-lg hover:shadow-xl transition-all flex items-center gap-2 hover:bg-gray-50 dark:hover:bg-gray-700"
          >
            <span className="text-xl">←</span>
            <span className="font-medium">{isFr ? 'Retour au Moment Divin' : 'Back to Divine Timing'}</span>
          </button>
          <LearningCenter currentLanguage={language} />
        </div>
      </div>
    );
  }

  if (educationView === 'planets') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 dark:from-gray-900 dark:via-purple-900 dark:to-gray-900">
        <div className="max-w-7xl mx-auto p-6">
          <button
            onClick={() => setEducationView('none')}
            className="mb-6 px-6 py-3 bg-white dark:bg-gray-800 text-gray-900 dark:text-white rounded-lg shadow-lg hover:shadow-xl transition-all flex items-center gap-2 hover:bg-gray-50 dark:hover:bg-gray-700"
          >
            <span className="text-xl">←</span>
            <span className="font-medium">{isFr ? 'Retour au Moment Divin' : 'Back to Divine Timing'}</span>
          </button>
          <PlanetGuidePanel
            selectedPlanet={currentHour?.planet.name || 'Sun'}
            currentLanguage={language}
          />
        </div>
      </div>
    );
  }

  if (educationView === 'glossary') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 dark:from-gray-900 dark:via-purple-900 dark:to-gray-900">
        <div className="max-w-7xl mx-auto p-6">
          <button
            onClick={() => setEducationView('none')}
            className="mb-6 px-6 py-3 bg-white dark:bg-gray-800 text-gray-900 dark:text-white rounded-lg shadow-lg hover:shadow-xl transition-all flex items-center gap-2 hover:bg-gray-50 dark:hover:bg-gray-700"
          >
            <span className="text-xl">←</span>
            <span className="font-medium">{isFr ? 'Retour au Moment Divin' : 'Back to Divine Timing'}</span>
          </button>
          <Glossary currentLanguage={language} />
        </div>
      </div>
    );
  }

  if (educationView === 'energy') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 dark:from-gray-900 dark:via-purple-900 dark:to-gray-900">
        <div className="max-w-7xl mx-auto p-6">
          <button
            onClick={() => setEducationView('none')}
            className="mb-6 px-6 py-3 bg-white dark:bg-gray-800 text-gray-900 dark:text-white rounded-lg shadow-lg hover:shadow-xl transition-all flex items-center gap-2 hover:bg-gray-50 dark:hover:bg-gray-700"
          >
            <span className="text-xl">←</span>
            <span className="font-medium">{isFr ? 'Retour au Moment Divin' : 'Back to Divine Timing'}</span>
          </button>
          <EnergyFlowChart
            hours={planetaryHours}
            userElement={userElement}
            currentHour={currentHour?.planet.name}
            onSelectHour={(index) => {
              const selectedHour = planetaryHours[index];
              if (selectedHour) {
                setCurrentHour(selectedHour);
                setEducationView('none');
              }
            }}
          />
        </div>
      </div>
    );
  }

  const alignment = currentHour ? calculateAlignment(userElement, currentHour.planet.element) : null;
  const spiritualInfo = currentHour ? getPlanetarySpirituality(currentHour.planet.name) : null;

  // Calculate personal Hadad alignment (Phase 2)
  const personalHadad = nameTotal && birthDate 
    ? calculatePersonalHadad(nameTotal, new Date(birthDate))
    : null;

  // Show disclaimer modal if not accepted
  if (showDisclaimer && !disclaimerAccepted) {
    return <DisclaimerModal onAccept={handleAcceptDisclaimer} />;
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header with back button */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => window.history.back()}
          className="flex items-center gap-2 px-4 py-2 text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white transition-colors rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"
        >
          <span className="text-xl">←</span>
          <span className="font-medium">{isFr ? 'Retour à l\'Accueil' : 'Back to Home'}</span>
        </button>
        <h2 className="text-xl font-bold text-gray-900 dark:text-white">
          {isFr ? '🌙 Moment Divin' : '🌙 Divine Timing'}
        </h2>
      </div>

      {/* Location indicator with Date Picker */}
      <div className="space-y-3">
        {/* Location Display */}
        <div className="flex items-center justify-between p-3 bg-gradient-to-r from-slate-50 to-gray-50 dark:from-slate-800 dark:to-gray-800 rounded-lg border border-slate-200 dark:border-slate-700">
          <div className="flex items-center gap-3">
            <MapPin className="w-5 h-5 text-amber-600 dark:text-amber-400" />
            <div>
              <div className="font-semibold text-gray-900 dark:text-white">
                {location?.cityName || (isFr ? 'Position actuelle' : 'Current location')}
                {!location?.isAccurate && (
                  <span className="ml-2 text-xs font-normal text-amber-600 dark:text-amber-400">
                    ({isFr ? 'Défaut: Makkah' : 'Default: Makkah'})
                  </span>
                )}
              </div>
              {location && (
                <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  {location.latitude.toFixed(4)}°, {location.longitude.toFixed(4)}°
                </div>
              )}
            </div>
          </div>
          <button
            onClick={requestLocation}
            disabled={isLoadingLocation}
            className="flex items-center gap-2 px-3 py-2 text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/20 rounded-lg transition-colors disabled:opacity-50"
            title={isFr ? 'Actualiser la position' : 'Refresh location'}
          >
            <RefreshCw className={`w-4 h-4 ${isLoadingLocation ? 'animate-spin' : ''}`} />
            <span className="text-sm font-medium">{isFr ? 'Actualiser' : 'Refresh'}</span>
          </button>
        </div>

        {/* Date Picker */}
        <div className="flex items-center justify-between p-3 bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-950/40 dark:to-purple-950/40 rounded-lg border border-indigo-200 dark:border-indigo-800">
          <div className="flex items-center gap-3">
            <Calendar className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <div>
              <div className="font-semibold text-gray-900 dark:text-white">
                {selectedDate.toLocaleDateString(isFr ? 'fr-FR' : 'en-US', { 
                  weekday: 'long', 
                  year: 'numeric', 
                  month: 'long', 
                  day: 'numeric' 
                })}
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                {selectedDate.toDateString() === new Date().toDateString() 
                  ? (isFr ? '📍 Aujourd\'hui' : '📍 Today')
                  : (isFr ? '📅 Planification future' : '📅 Future planning')}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {selectedDate.toDateString() !== new Date().toDateString() && (
              <button
                onClick={() => setSelectedDate(new Date())}
                className="px-3 py-2 text-xs font-medium bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-600 transition-colors"
              >
                {isFr ? 'Aujourd\'hui' : 'Today'}
              </button>
            )}
            <input data-clarity-mask="true"
              type="date"
              value={selectedDate.toISOString().split('T')[0]}
              onChange={(e) => setSelectedDate(new Date(e.target.value + 'T12:00:00'))}
              className="px-3 py-2 text-sm font-medium bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 border border-indigo-300 dark:border-indigo-700 rounded-lg hover:bg-indigo-50 dark:hover:bg-indigo-900/30 transition-colors cursor-pointer"
            />
          </div>
        </div>
      </div>

      {locationError && (
        <div className="p-3 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded-lg text-sm text-amber-800 dark:text-amber-200">
          {locationError}
        </div>
      )}

      {/* Main energy card */}
      {currentHour && alignment && (
        <EnergyCard
          currentHour={currentHour}
          alignment={alignment}
          userElement={userElement}
          onViewTimeline={() => setShowTimeline(true)}
          onOpenDhikr={() => setShowDhikr(true)}
          currentTime={currentTime}
        />
      )}

      {/* Phase C: Manzil compact — same tier as current hour */}
      <ManzilOfTodayCard language={isFr ? 'fr' : 'en'} />

      {/* Spiritual Components - Divine Name & Quranic Verse */}
      {currentHour && spiritualInfo && (
        <div className="grid md:grid-cols-2 gap-6">
          {/* Divine Name Card */}
          <DivineNameCard
            planetName={currentHour.planet.name}
            divineNameData={spiritualInfo.divineNames.primary}
            secondaryNames={spiritualInfo.divineNames.secondary}
            onOpenDhikr={() => setShowDhikr(true)}
          />

          {/* Quranic Verse Display */}
          <QuranicVerseDisplay
            verse={spiritualInfo.quranConnection.primaryVerse}
            reflectionPrompt={spiritualInfo.quranConnection.reflectionPrompt}
            reflectionPromptFr={spiritualInfo.quranConnection.reflectionPromptFr}
          />
        </div>
      )}

      {/* PHASE 2: Prayer Times (Manzil elevated above — compact card) */}
      {currentHour && location && (
        <div className="space-y-6">
          <PrayerTimeIntegration
            currentPlanet={currentHour.planet.name}
            userCoordinates={{
              latitude: location.latitude,
              longitude: location.longitude,
            }}
          />
          {/* Full mansion panel kept for synergy detail; compact card is primary */}
          <details className="group rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/40 dark:bg-indigo-950/20">
            <summary className="cursor-pointer list-none px-4 py-3 text-sm font-semibold text-indigo-800 dark:text-indigo-200 flex items-center justify-between">
              <span>{isFr ? 'Détail manzil (synergie heure)' : 'Manzil detail (hour synergy)'}</span>
              <span className="text-xs font-normal text-indigo-500 group-open:hidden">▶</span>
              <span className="text-xs font-normal text-indigo-500 hidden group-open:inline">▼</span>
            </summary>
            <div className="px-2 pb-4">
              <LunarMansionDisplay currentPlanet={currentHour.planet.name} />
            </div>
          </details>
        </div>
      )}

      {/* PHASE 2: Personal Alignment Score */}
      {personalHadad && currentHour && (
        <AlignmentScoreDisplay
          personalHadad={personalHadad}
          currentPlanet={currentHour.planet.name}
        />
      )}

      {/* Purpose selector */}
      <PurposeSelector
        currentHour={currentHour}
        alignment={alignment}
        selectedPurpose={selectedPurpose}
        onSelectPurpose={setSelectedPurpose}
      />

      {/* Quick actions */}
      <div className="grid grid-cols-2 gap-3">
        <button
          onClick={() => setShowTimeline(true)}
          className="p-4 bg-gradient-to-br from-indigo-50 to-purple-50 dark:from-indigo-950/30 dark:to-purple-950/30 border border-indigo-200 dark:border-indigo-800 rounded-xl hover:shadow-lg transition-all"
        >
          <div className="text-2xl mb-2">📅</div>
          <div className="font-semibold text-slate-900 dark:text-slate-100">
            {isFr ? 'Voir la Timeline' : 'View Timeline'}
          </div>
          <div className="text-xs text-slate-600 dark:text-slate-400 mt-1">
            {isFr ? 'Toute la journée' : 'Full day view'}
          </div>
        </button>

        <button
          onClick={() => setShowDhikr(true)}
          className="p-4 bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-950/30 dark:to-teal-950/30 border border-emerald-200 dark:border-emerald-800 rounded-xl hover:shadow-lg transition-all"
        >
          <div className="text-2xl mb-2">📿</div>
          <div className="font-semibold text-slate-900 dark:text-slate-100">
            {isFr ? 'Dhikr Recommandé' : 'Recommended Dhikr'}
          </div>
          <div className="text-xs text-slate-600 dark:text-slate-400 mt-1">
            {isFr ? 'Pratique spirituelle' : 'Spiritual practice'}
          </div>
        </button>
      </div>

      {/* Phase 3: Educational Resources Section */}
      <div className="bg-gradient-to-br from-indigo-50 to-purple-50 dark:from-indigo-950/30 dark:to-purple-950/30 rounded-2xl p-8 border border-indigo-200 dark:border-indigo-800">
        <div className="text-center mb-6">
          <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
            {isFr ? '📚 Ressources Éducatives' : '📚 Educational Resources'}
          </h3>
          <p className="text-gray-600 dark:text-gray-400">
            {isFr
              ? 'Approfondissez votre compréhension des heures planétaires'
              : 'Deepen your understanding of planetary hours'}
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Learning Center */}
          <button
            onClick={() => setEducationView('learning')}
            className="p-6 bg-white dark:bg-gray-800 rounded-xl shadow-lg hover:shadow-2xl transition-all group"
          >
            <div className="text-4xl mb-3 group-hover:scale-110 transition-transform">📚</div>
            <h4 className="font-bold text-gray-900 dark:text-white mb-2">
              {isFr ? 'Centre d\'Apprentissage' : 'Learning Center'}
            </h4>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {isFr
                ? 'Introduction complète aux heures planétaires islamiques'
                : 'Complete introduction to Islamic planetary hours'}
            </p>
          </button>

          {/* Planet Guides */}
          <button
            onClick={() => setEducationView('planets')}
            className="p-6 bg-white dark:bg-gray-800 rounded-xl shadow-lg hover:shadow-2xl transition-all group"
          >
            <div className="text-4xl mb-3 group-hover:scale-110 transition-transform">🪐</div>
            <h4 className="font-bold text-gray-900 dark:text-white mb-2">
              {isFr ? 'Guides Planétaires' : 'Planet Guides'}
            </h4>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {isFr
                ? 'Explorez les 7 planètes avec contexte islamique'
                : 'Explore all 7 planets with Islamic context'}
            </p>
          </button>

          {/* Glossary */}
          <button
            onClick={() => setEducationView('glossary')}
            className="p-6 bg-white dark:bg-gray-800 rounded-xl shadow-lg hover:shadow-2xl transition-all group"
          >
            <div className="text-4xl mb-3 group-hover:scale-110 transition-transform">📖</div>
            <h4 className="font-bold text-gray-900 dark:text-white mb-2">
              {isFr ? 'Glossaire' : 'Glossary'}
            </h4>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {isFr
                ? 'Termes arabes et concepts spirituels'
                : 'Arabic terms and spiritual concepts'}
            </p>
          </button>

          {/* Energy Flow */}
          <button
            onClick={() => setEducationView('energy')}
            className="p-6 bg-white dark:bg-gray-800 rounded-xl shadow-lg hover:shadow-2xl transition-all group"
          >
            <div className="text-4xl mb-3 group-hover:scale-110 transition-transform">⚡</div>
            <h4 className="font-bold text-gray-900 dark:text-white mb-2">
              {isFr ? 'Flux d\'Énergie' : 'Energy Flow'}
            </h4>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {isFr
                ? 'Visualisez l\'énergie quotidienne'
                : 'Visualize daily energy patterns'}
            </p>
          </button>
        </div>
      </div>

      {/* Disclaimer */}
      <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-lg text-xs text-slate-600 dark:text-slate-400 text-center">
        {isFr 
          ? '🌙 Les heures planétaires sont calculées selon les traditions islamiques classiques. Utilisez ce guide avec votre propre discernement.'
          : '🌙 Planetary hours are calculated according to classical Islamic traditions. Use this guidance with your own discernment.'}
      </div>

      {/* AI Chat Assistant */}
      {currentHour && location && (() => {
        // Find current hour index and next hour
        const currentIndex = planetaryHours.findIndex(h => 
          h.startTime <= currentTime && h.endTime > currentTime
        );
        const nextHour = currentIndex >= 0 && currentIndex < planetaryHours.length - 1
          ? planetaryHours[currentIndex + 1]
          : null;

        return (
          <AIChat
            calculationData={{
              // User Info
              userElement,
              userName,
              birthDate,
              nameTotal,
              
              // Location & Time
              location: {
                city: location.cityName || 'Unknown',
                latitude: location.latitude.toFixed(4),
                longitude: location.longitude.toFixed(4),
              },
              currentDate: currentTime.toLocaleDateString('en-US', { 
                weekday: 'long', 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
              }),
              currentTime: currentTime.toLocaleTimeString('en-US', {
                hour: '2-digit',
                minute: '2-digit',
              }),
              weekday: currentTime.toLocaleDateString('en-US', { weekday: 'long' }),
              
              // Current Planetary Hour
              currentHour: {
                planet: currentHour.planet.name,
                planetArabic: currentHour.planet.nameArabic,
                element: currentHour.planet.element,
                isDayHour: currentHour.isDayHour,
                progress: Math.round(((currentTime.getTime() - currentHour.startTime.getTime()) / (currentHour.endTime.getTime() - currentHour.startTime.getTime())) * 100),
                minutesRemaining: Math.round((currentHour.endTime.getTime() - currentTime.getTime()) / 60000),
                hourNumber: currentIndex + 1,
              },
              
              // Next Planetary Hour
              nextHour: nextHour ? {
                planet: nextHour.planet.name,
                planetArabic: nextHour.planet.nameArabic,
                element: nextHour.planet.element,
                startTime: nextHour.startTime.toLocaleTimeString('en-US', {
                  hour: '2-digit',
                  minute: '2-digit',
                }),
              } : null,
              
              // Alignment & Purpose
              alignment: calculateAlignment(userElement, currentHour.planet.element),
              isRestDay,
              selectedPurpose,
              
              // Spiritual Context
              divineName: getPlanetarySpirituality(currentHour.planet.name)?.divineNames.primary.transliteration || '',
              divineNameArabic: getPlanetarySpirituality(currentHour.planet.name)?.divineNames.primary.arabic || '',
              focus: getPlanetarySpirituality(currentHour.planet.name)?.spiritualGuidance.focus || '',
              caution: getPlanetarySpirituality(currentHour.planet.name)?.spiritualGuidance.caution || '',
              
              // Day Overview
              totalHoursToday: planetaryHours.length,
              dayRulerPlanet: planetaryHours[0]?.planet.name || 'Unknown',
              allHoursToday: planetaryHours.map(h => ({
                planet: h.planet.name,
                element: h.planet.element,
                startTime: h.startTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
              })),
            }}
            analysisType="divine-timing"
            language={language as 'ar' | 'en' | 'fr'}
          />
        );
      })()}
    </div>
  );
}
