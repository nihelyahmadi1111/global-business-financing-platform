import React, { useState } from 'react';
import { Building2 } from 'lucide-react';

export const PLATFORM_IMAGES = {
  heroTower: '/src/assets/images/hero_corporate_building_1794909923311.jpg',
  bankFacade: '/src/assets/images/bank_building_exterior_1794909923789.jpg',
  companyCampus: '/src/assets/images/company_campus_glass_1794909924642.jpg',
  logisticsHub: '/src/assets/images/industrial_logistics_hub_1794909924601.jpg',
  heroAdvisory: '/src/assets/images/hero_financial_advisory_1795441260607.jpg',
  businessOwnerOffice: '/src/assets/images/business_owner_office_1795441259990.jpg',
  corporateTeamConsult: '/src/assets/images/corporate_team_consult_1795441260423.jpg',
} as const;

export function getOpportunityPhoto(sectorOrCountry: string, index = 0): string {
  const s = (sectorOrCountry || '').toLowerCase();
  if (s.includes('logistics') || s.includes('manufacturing') || s.includes('construction') || s.includes('industrial')) {
    return index % 2 === 0 ? PLATFORM_IMAGES.logisticsHub : PLATFORM_IMAGES.companyCampus;
  }
  if (s.includes('bank') || s.includes('credit') || s.includes('finance')) {
    return PLATFORM_IMAGES.bankFacade;
  }
  const pool = [PLATFORM_IMAGES.companyCampus, PLATFORM_IMAGES.logisticsHub, PLATFORM_IMAGES.bankFacade];
  return pool[index % pool.length];
}

export const ArchitecturalImage: React.FC<{
  src: string;
  alt: string;
  className?: string;
  label?: string;
}> = ({ src, alt, className = 'w-full h-full object-cover', label }) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className={`bg-gradient-to-br from-[#102440] via-[#142C4B] to-[#263445] flex flex-col items-center justify-center text-white/80 p-4 ${className}`}>
        <Building2 className="w-8 h-8 text-[#C6A66A] mb-2" />
        {label && <span className="text-xs font-medium text-center">{label}</span>}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
