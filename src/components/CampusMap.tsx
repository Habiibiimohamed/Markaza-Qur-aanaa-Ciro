import React, { useMemo, useState } from 'react';
import {
  AdvancedMarker,
  APIProvider,
  InfoWindow,
  Map as GoogleMap,
  Pin,
} from '@vis.gl/react-google-maps';
import { ExternalLink, MapPin } from 'lucide-react';
import { Language } from '../types';
import { TENANT_BRANCHES, TenantBranch } from '../data/multiTenantData';

const MAPS_ATTRIBUTION_ID = ['gmp_mcp_codeassist_v1_aistudio'];
const DEFAULT_CENTER = { lat: 9.085, lng: 40.865 };

interface CampusMapProps {
  lang?: Language;
  branches?: TenantBranch[];
  selectedBranchId?: string;
  onSelectBranch?: (branchId: string) => void;
  heightClass?: string;
  showBranchChips?: boolean;
}

export const CampusMap: React.FC<CampusMapProps> = ({
  lang = 'om',
  branches = TENANT_BRANCHES,
  selectedBranchId,
  onSelectBranch,
  heightClass = 'h-[360px]',
  showBranchChips = true,
}) => {
  const apiKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '').trim();
  const [internalSelectedId, setInternalSelectedId] = useState<string>(
    selectedBranchId && selectedBranchId !== 'all'
      ? selectedBranchId
      : branches[0]?.id || ''
  );
  const [infoOpen, setInfoOpen] = useState(true);

  const mappableBranches = useMemo(
    () =>
      branches.filter(
        (b): b is TenantBranch & { lat: number; lng: number } =>
          typeof b.lat === 'number' && typeof b.lng === 'number'
      ),
    [branches]
  );

  const activeId =
    selectedBranchId && selectedBranchId !== 'all'
      ? selectedBranchId
      : internalSelectedId;

  const activeBranch =
    mappableBranches.find((b) => b.id === activeId) || mappableBranches[0] || null;

  const center = activeBranch
    ? { lat: activeBranch.lat, lng: activeBranch.lng }
    : DEFAULT_CENTER;

  const handleSelect = (branch: TenantBranch) => {
    setInternalSelectedId(branch.id);
    setInfoOpen(true);
    onSelectBranch?.(branch.id);
  };

  const buildExternalSearchUrl = (branch: TenantBranch) =>
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      `${branch.name}, ${branch.city}, ${branch.country}`
    )}`;

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      {showBranchChips && mappableBranches.length > 0 && (
        <div className="p-3 bg-[#F2F5F9] border-b border-slate-200 flex flex-wrap gap-1.5">
          {mappableBranches.map((branch) => {
            const isSelected = activeBranch?.id === branch.id;
            return (
              <button
                key={branch.id}
                type="button"
                onClick={() => handleSelect(branch)}
                className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#0B2545] text-[#E5C97B]'
                    : 'bg-white text-slate-700 border border-slate-200 hover:border-[#0B2545]'
                }`}
              >
                {branch.name}
              </button>
            );
          })}
        </div>
      )}

      {apiKey ? (
        <div className={`w-full ${heightClass} relative`}>
          <APIProvider
            apiKey={apiKey}
            language="en"
            region="ET"
          >
            <GoogleMap
              defaultCenter={center}
              center={center}
              defaultZoom={15}
              mapId="DEMO_MAP_ID"
              gestureHandling="cooperative"
              disableDefaultUI={false}
              internalUsageAttributionIds={MAPS_ATTRIBUTION_ID}
              className="w-full h-full"
            >
              {mappableBranches.map((branch) => {
                const isSelected = activeBranch?.id === branch.id;
                return (
                  <AdvancedMarker
                    key={branch.id}
                    position={{ lat: branch.lat, lng: branch.lng }}
                    title={branch.name}
                    onClick={() => handleSelect(branch)}
                  >
                    <Pin
                      background={isSelected ? '#C8A44D' : '#0B2545'}
                      borderColor={isSelected ? '#071A33' : '#C8A44D'}
                      glyphColor={isSelected ? '#071A33' : '#FFFFFF'}
                    />
                  </AdvancedMarker>
                );
              })}

              {activeBranch && infoOpen && (
                <InfoWindow
                  position={{ lat: activeBranch.lat, lng: activeBranch.lng }}
                  onCloseClick={() => setInfoOpen(false)}
                >
                  <div className="p-1 max-w-[230px] text-slate-800 space-y-1">
                    <p className="text-xs font-bold text-[#0B2545] leading-snug">
                      {activeBranch.name}
                    </p>
                    <p className="text-[11px] text-slate-600">
                      {activeBranch.city}, {activeBranch.country} · {activeBranch.mode}
                    </p>
                    {activeBranch.locationNote && (
                      <p className="text-[10px] text-amber-800 bg-amber-50 px-1.5 py-0.5 rounded">
                        {activeBranch.locationNote}
                      </p>
                    )}
                    <a
                      href={buildExternalSearchUrl(activeBranch)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0B2545] underline pt-0.5"
                    >
                      {lang === 'om' ? 'Google Maps irratti bani' : 'Open in Google Maps'}
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </InfoWindow>
              )}
            </GoogleMap>
          </APIProvider>
        </div>
      ) : (
        <div
          className={`w-full ${heightClass} bg-[#0B2545] text-white flex flex-col items-center justify-center p-6 text-center gap-3`}
        >
          <div className="w-12 h-12 rounded-xl bg-[#C8A44D]/15 border border-[#C8A44D] flex items-center justify-center text-[#E5C97B]">
            <MapPin className="w-6 h-6" />
          </div>
          <p className="text-sm font-semibold">
            {lang === 'om'
              ? 'Kaartaan Google Maps qophii irratti argama.'
              : 'Interactive Google Map is awaiting API key configuration.'}
          </p>
          {activeBranch && (
            <a
              href={buildExternalSearchUrl(activeBranch)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-[#C8A44D] text-[#071A33] rounded-lg hover:bg-[#E5C97B]"
            >
              {activeBranch.name}
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      )}

      <div className="px-4 py-2.5 bg-white border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-slate-500">
          {lang === 'om'
            ? 'Bakka magaalaa Chiro — teessoo sirrii adminiin mirkaneessaa.'
            : 'Chiro city hub area — verify exact branch coordinates before navigation.'}
        </span>
        {activeBranch && (
          <a
            href={buildExternalSearchUrl(activeBranch)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-[#0B2545] hover:text-[#A68432]"
          >
            {lang === 'om' ? 'Kallattii Argadhu' : 'Search Directions'}
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        )}
      </div>
    </div>
  );
};

export default CampusMap;
