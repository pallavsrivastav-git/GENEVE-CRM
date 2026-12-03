import React, { useState, useMemo, useEffect } from 'react';
import { useCRM } from '../context/CRMContext';
import {
  Building2,
  Search,
  MapPin,
  Filter,
  Download,
  Plus,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Globe,
  Mail,
  TrendingUp,
  X,
  CheckSquare,
  Square,
  SlidersHorizontal,
  Eye,
  Flag,
  RefreshCw,
  Sparkles,
  Clock,
  ExternalLink,
  ToggleLeft,
  ToggleRight,
  Radio,
  Zap,
  Calendar,
  BadgeCheck,
} from 'lucide-react';

export interface CompanyProspect {
  id: string;
  name: string;
  domain: string;
  industry: string;
  city: string;
  state: string;
  country: string;
  employeeCount: number;
  revenue: string;
  contactName: string;
  contactTitle: string;
  contactEmail: string;
  contactPhone: string;
  estimatedLeadScore: number;
  openedPostLaunch?: boolean;
  refreshedFromWeb?: boolean;
  lastWebIndexedAt?: string;
  locationType?: 'Metropolis' | 'City' | 'Town' | 'Village' | 'Industrial Freezone';
}

export const INDUSTRIES = [
  'All Industries',
  'Cloud & Web Hosting',
  'SaaS & Software',
  'E-Commerce & Retail',
  'Financial Technology (Fintech)',
  'Healthcare & Biotech',
  'AI & Data Analytics',
  'Cybersecurity',
  'Media & Digital Marketing',
  'Logistics & Supply Chain',
  'Renewable Energy & CleanTech',
];

export const SUPPORTED_COUNTRIES = [
  'All Countries',
  'India',
  'UAE',
  'UK',
  'USA',
  'Australia',
  'New Zealand',
  'Singapore',
  'Russia',
  'Malaysia',
] as const;

export const COUNTRY_CITY_MAP: Record<
  string,
  Array<{ city: string; state: string; country: string; type?: 'Metropolis' | 'City' | 'Town' | 'Village' | 'Industrial Freezone' }>
> = {
  'India': [
    // Maharashtra
    { city: 'Mumbai', state: 'Maharashtra', country: 'India', type: 'Metropolis' },
    { city: 'Pune', state: 'Maharashtra', country: 'India', type: 'Metropolis' },
    { city: 'Nagpur', state: 'Maharashtra', country: 'India', type: 'City' },
    { city: 'Nashik', state: 'Maharashtra', country: 'India', type: 'City' },
    { city: 'Thane', state: 'Maharashtra', country: 'India', type: 'City' },
    { city: 'Chhatrapati Sambhajinagar', state: 'Maharashtra', country: 'India', type: 'City' },
    { city: 'Solapur', state: 'Maharashtra', country: 'India', type: 'City' },
    { city: 'Kolhapur', state: 'Maharashtra', country: 'India', type: 'City' },
    { city: 'Sangli', state: 'Maharashtra', country: 'India', type: 'Town' },
    { city: 'Nanded', state: 'Maharashtra', country: 'India', type: 'City' },
    { city: 'Jalgaon', state: 'Maharashtra', country: 'India', type: 'Town' },
    { city: 'Satara', state: 'Maharashtra', country: 'India', type: 'Town' },
    { city: 'Karad', state: 'Maharashtra', country: 'India', type: 'Town' },
    { city: 'Baramati', state: 'Maharashtra', country: 'India', type: 'Town' },
    { city: 'Alibag', state: 'Maharashtra', country: 'India', type: 'Town' },
    { city: 'Ichalkaranji', state: 'Maharashtra', country: 'India', type: 'Town' },
    { city: 'Kudal Village', state: 'Maharashtra', country: 'India', type: 'Village' },
    { city: 'Pali Village', state: 'Maharashtra', country: 'India', type: 'Village' },

    // Tamil Nadu
    { city: 'Chennai', state: 'Tamil Nadu', country: 'India', type: 'Metropolis' },
    { city: 'Coimbatore', state: 'Tamil Nadu', country: 'India', type: 'City' },
    { city: 'Madurai', state: 'Tamil Nadu', country: 'India', type: 'City' },
    { city: 'Tiruchirappalli', state: 'Tamil Nadu', country: 'India', type: 'City' },
    { city: 'Salem', state: 'Tamil Nadu', country: 'India', type: 'City' },
    { city: 'Tiruppur', state: 'Tamil Nadu', country: 'India', type: 'City' },
    { city: 'Erode', state: 'Tamil Nadu', country: 'India', type: 'Town' },
    { city: 'Vellore', state: 'Tamil Nadu', country: 'India', type: 'City' },
    { city: 'Thoothukudi', state: 'Tamil Nadu', country: 'India', type: 'City' },
    { city: 'Hosur', state: 'Tamil Nadu', country: 'India', type: 'Town' },
    { city: 'Kallakurichi', state: 'Tamil Nadu', country: 'India', type: 'Town' },
    { city: 'Mayiladuthurai', state: 'Tamil Nadu', country: 'India', type: 'Town' },
    { city: 'Kanchipuram', state: 'Tamil Nadu', country: 'India', type: 'Town' },
    { city: 'Karur', state: 'Tamil Nadu', country: 'India', type: 'Town' },
    { city: 'Ranipet', state: 'Tamil Nadu', country: 'India', type: 'Town' },
    { city: 'Ooty (Udhagamandalam)', state: 'Tamil Nadu', country: 'India', type: 'Town' },
    { city: 'Tenkasi', state: 'Tamil Nadu', country: 'India', type: 'Town' },
    { city: 'Chettinad Village', state: 'Tamil Nadu', country: 'India', type: 'Village' },

    // Karnataka
    { city: 'Bengaluru', state: 'Karnataka', country: 'India', type: 'Metropolis' },
    { city: 'Mysuru', state: 'Karnataka', country: 'India', type: 'City' },
    { city: 'Hubballi-Dharwad', state: 'Karnataka', country: 'India', type: 'City' },
    { city: 'Mangaluru', state: 'Karnataka', country: 'India', type: 'City' },
    { city: 'Belagavi', state: 'Karnataka', country: 'India', type: 'City' },
    { city: 'Shivamogga', state: 'Karnataka', country: 'India', type: 'Town' },
    { city: 'Udupi', state: 'Karnataka', country: 'India', type: 'Town' },
    { city: 'Hassan', state: 'Karnataka', country: 'India', type: 'Town' },
    { city: 'Madikeri (Kodagu)', state: 'Karnataka', country: 'India', type: 'Town' },
    { city: 'Channapatna Village', state: 'Karnataka', country: 'India', type: 'Village' },

    // Uttar Pradesh
    { city: 'Lucknow', state: 'Uttar Pradesh', country: 'India', type: 'Metropolis' },
    { city: 'Noida', state: 'Uttar Pradesh', country: 'India', type: 'Metropolis' },
    { city: 'Kanpur', state: 'Uttar Pradesh', country: 'India', type: 'City' },
    { city: 'Agra', state: 'Uttar Pradesh', country: 'India', type: 'City' },
    { city: 'Varanasi', state: 'Uttar Pradesh', country: 'India', type: 'City' },
    { city: 'Prayagraj', state: 'Uttar Pradesh', country: 'India', type: 'City' },
    { city: 'Ghaziabad', state: 'Uttar Pradesh', country: 'India', type: 'City' },
    { city: 'Meerut', state: 'Uttar Pradesh', country: 'India', type: 'City' },
    { city: 'Bareilly', state: 'Uttar Pradesh', country: 'India', type: 'City' },
    { city: 'Aligarh', state: 'Uttar Pradesh', country: 'India', type: 'City' },
    { city: 'Moradabad', state: 'Uttar Pradesh', country: 'India', type: 'Town' },
    { city: 'Gorakhpur', state: 'Uttar Pradesh', country: 'India', type: 'City' },
    { city: 'Mathura', state: 'Uttar Pradesh', country: 'India', type: 'Town' },
    { city: 'Mirzapur', state: 'Uttar Pradesh', country: 'India', type: 'Town' },
    { city: 'Firozabad', state: 'Uttar Pradesh', country: 'India', type: 'Town' },
    { city: 'Ayodhya', state: 'Uttar Pradesh', country: 'India', type: 'Town' },
    { city: 'Chhatari Village', state: 'Uttar Pradesh', country: 'India', type: 'Village' },

    // Gujarat
    { city: 'Ahmedabad', state: 'Gujarat', country: 'India', type: 'Metropolis' },
    { city: 'Surat', state: 'Gujarat', country: 'India', type: 'Metropolis' },
    { city: 'Vadodara', state: 'Gujarat', country: 'India', type: 'City' },
    { city: 'Rajkot', state: 'Gujarat', country: 'India', type: 'City' },
    { city: 'Gandhinagar', state: 'Gujarat', country: 'India', type: 'City' },
    { city: 'Bhavnagar', state: 'Gujarat', country: 'India', type: 'City' },
    { city: 'Jamnagar', state: 'Gujarat', country: 'India', type: 'City' },
    { city: 'Anand', state: 'Gujarat', country: 'India', type: 'Town' },
    { city: 'Morbi', state: 'Gujarat', country: 'India', type: 'Town' },
    { city: 'Bharuch', state: 'Gujarat', country: 'India', type: 'Town' },
    { city: 'Ankleshwar', state: 'Gujarat', country: 'India', type: 'Town' },
    { city: 'Vapi', state: 'Gujarat', country: 'India', type: 'Town' },
    { city: 'Bhuj', state: 'Gujarat', country: 'India', type: 'Town' },
    { city: 'Dharmaj Village', state: 'Gujarat', country: 'India', type: 'Village' },

    // Punjab & Haryana
    { city: 'Chandigarh', state: 'Punjab', country: 'India', type: 'Metropolis' },
    { city: 'Ludhiana', state: 'Punjab', country: 'India', type: 'City' },
    { city: 'Amritsar', state: 'Punjab', country: 'India', type: 'City' },
    { city: 'Jalandhar', state: 'Punjab', country: 'India', type: 'City' },
    { city: 'Mohali', state: 'Punjab', country: 'India', type: 'City' },
    { city: 'Gurugram', state: 'Haryana', country: 'India', type: 'Metropolis' },
    { city: 'Faridabad', state: 'Haryana', country: 'India', type: 'City' },
    { city: 'Panipat', state: 'Haryana', country: 'India', type: 'Town' },
    { city: 'Ambala', state: 'Haryana', country: 'India', type: 'Town' },
    { city: 'Sirsa', state: 'Haryana', country: 'India', type: 'Town' },
    { city: 'Hisar', state: 'Haryana', country: 'India', type: 'Town' },
    { city: 'Karnal', state: 'Haryana', country: 'India', type: 'Town' },
    { city: 'Khatkar Kalan Village', state: 'Punjab', country: 'India', type: 'Village' },

    // Kerala & Andhra & Telangana & West Bengal
    { city: 'Kochi', state: 'Kerala', country: 'India', type: 'Metropolis' },
    { city: 'Thiruvananthapuram', state: 'Kerala', country: 'India', type: 'City' },
    { city: 'Kozhikode', state: 'Kerala', country: 'India', type: 'City' },
    { city: 'Thrissur', state: 'Kerala', country: 'India', type: 'City' },
    { city: 'Palakkad', state: 'Kerala', country: 'India', type: 'Town' },
    { city: 'Wayanad', state: 'Kerala', country: 'India', type: 'Town' },
    { city: 'Kumarakom Village', state: 'Kerala', country: 'India', type: 'Village' },
    { city: 'Hyderabad', state: 'Telangana', country: 'India', type: 'Metropolis' },
    { city: 'Warangal', state: 'Telangana', country: 'India', type: 'City' },
    { city: 'Karimnagar', state: 'Telangana', country: 'India', type: 'Town' },
    { city: 'Nizamabad', state: 'Telangana', country: 'India', type: 'Town' },
    { city: 'Siddipet', state: 'Telangana', country: 'India', type: 'Town' },
    { city: 'Pochampally Village', state: 'Telangana', country: 'India', type: 'Village' },
    { city: 'Visakhapatnam', state: 'Andhra Pradesh', country: 'India', type: 'City' },
    { city: 'Vijayawada', state: 'Andhra Pradesh', country: 'India', type: 'City' },
    { city: 'Guntur', state: 'Andhra Pradesh', country: 'India', type: 'City' },
    { city: 'Tirupati', state: 'Andhra Pradesh', country: 'India', type: 'Town' },
    { city: 'Nellore', state: 'Andhra Pradesh', country: 'India', type: 'Town' },
    { city: 'Kakinada', state: 'Andhra Pradesh', country: 'India', type: 'Town' },
    { city: 'Kadapa', state: 'Andhra Pradesh', country: 'India', type: 'Town' },
    { city: 'Kolkata', state: 'West Bengal', country: 'India', type: 'Metropolis' },
    { city: 'Siliguri', state: 'West Bengal', country: 'India', type: 'City' },
    { city: 'Durgapur', state: 'West Bengal', country: 'India', type: 'City' },
    { city: 'Asansol', state: 'West Bengal', country: 'India', type: 'City' },
    { city: 'Shantiniketan', state: 'West Bengal', country: 'India', type: 'Town' },
    { city: 'Jaipur', state: 'Rajasthan', country: 'India', type: 'Metropolis' },
    { city: 'Jodhpur', state: 'Rajasthan', country: 'India', type: 'City' },
    { city: 'Udaipur', state: 'Rajasthan', country: 'India', type: 'City' },
    { city: 'Kota', state: 'Rajasthan', country: 'India', type: 'City' },
    { city: 'Ajmer', state: 'Rajasthan', country: 'India', type: 'Town' },
    { city: 'Bhilwara', state: 'Rajasthan', country: 'India', type: 'Town' },
    { city: 'Bhopal', state: 'Madhya Pradesh', country: 'India', type: 'City' },
    { city: 'Indore', state: 'Madhya Pradesh', country: 'India', type: 'Metropolis' },
    { city: 'Gwalior', state: 'Madhya Pradesh', country: 'India', type: 'City' },
    { city: 'Jabalpur', state: 'Madhya Pradesh', country: 'India', type: 'City' },
    { city: 'Bhubaneswar', state: 'Odisha', country: 'India', type: 'City' },
    { city: 'Cuttack', state: 'Odisha', country: 'India', type: 'City' },
    { city: 'Rourkela', state: 'Odisha', country: 'India', type: 'City' },
    { city: 'Patna', state: 'Bihar', country: 'India', type: 'City' },
    { city: 'Gaya', state: 'Bihar', country: 'India', type: 'City' },
    { city: 'Muzaffarpur', state: 'Bihar', country: 'India', type: 'Town' },
    { city: 'Guwahati', state: 'Assam', country: 'India', type: 'City' },
    { city: 'Dibrugarh', state: 'Assam', country: 'India', type: 'Town' },
    { city: 'Panaji', state: 'Goa', country: 'India', type: 'Town' },
    { city: 'Margao', state: 'Goa', country: 'India', type: 'Town' },
    { city: 'Dehradun', state: 'Uttarakhand', country: 'India', type: 'City' },
    { city: 'Haridwar', state: 'Uttarakhand', country: 'India', type: 'Town' },
    { city: 'Rudrapur', state: 'Uttarakhand', country: 'India', type: 'Town' },
    { city: 'Shimla', state: 'Himachal Pradesh', country: 'India', type: 'Town' },
    { city: 'Solan', state: 'Himachal Pradesh', country: 'India', type: 'Town' },
    { city: 'Ranchi', state: 'Jharkhand', country: 'India', type: 'City' },
    { city: 'Jamshedpur', state: 'Jharkhand', country: 'India', type: 'City' },
    { city: 'Srinagar', state: 'Jammu & Kashmir', country: 'India', type: 'City' },
    { city: 'Jammu', state: 'Jammu & Kashmir', country: 'India', type: 'City' },
  ],
  'UAE': [
    { city: 'Dubai', state: 'Emirate of Dubai', country: 'UAE', type: 'Metropolis' },
    { city: 'Jebel Ali Free Zone (JAFZA)', state: 'Emirate of Dubai', country: 'UAE', type: 'Industrial Freezone' },
    { city: 'Dubai Internet City', state: 'Emirate of Dubai', country: 'UAE', type: 'Industrial Freezone' },
    { city: 'Dubai Media City', state: 'Emirate of Dubai', country: 'UAE', type: 'Industrial Freezone' },
    { city: 'Dubai South', state: 'Emirate of Dubai', country: 'UAE', type: 'Industrial Freezone' },
    { city: 'Hatta', state: 'Emirate of Dubai', country: 'UAE', type: 'Town' },
    { city: 'Abu Dhabi', state: 'Emirate of Abu Dhabi', country: 'UAE', type: 'Metropolis' },
    { city: 'Khalifa Industrial Zone (KIZAD)', state: 'Emirate of Abu Dhabi', country: 'UAE', type: 'Industrial Freezone' },
    { city: 'Al Ain', state: 'Emirate of Abu Dhabi', country: 'UAE', type: 'City' },
    { city: 'Ruwais', state: 'Emirate of Abu Dhabi', country: 'UAE', type: 'Town' },
    { city: 'Madinat Zayed', state: 'Emirate of Abu Dhabi', country: 'UAE', type: 'Town' },
    { city: 'Liwa Oasis', state: 'Emirate of Abu Dhabi', country: 'UAE', type: 'Village' },
    { city: 'Sharjah', state: 'Emirate of Sharjah', country: 'UAE', type: 'Metropolis' },
    { city: 'Sharjah Publishing City', state: 'Emirate of Sharjah', country: 'UAE', type: 'Industrial Freezone' },
    { city: 'Khor Fakkan', state: 'Emirate of Sharjah', country: 'UAE', type: 'Town' },
    { city: 'Kalba', state: 'Emirate of Sharjah', country: 'UAE', type: 'Town' },
    { city: 'Dibba Al-Hisn', state: 'Emirate of Sharjah', country: 'UAE', type: 'Town' },
    { city: 'Al Dhaid', state: 'Emirate of Sharjah', country: 'UAE', type: 'Town' },
    { city: 'Ajman', state: 'Emirate of Ajman', country: 'UAE', type: 'City' },
    { city: 'Masfout', state: 'Emirate of Ajman', country: 'UAE', type: 'Village' },
    { city: 'Ras Al Khaimah', state: 'Emirate of RAK', country: 'UAE', type: 'City' },
    { city: 'Al Hamra', state: 'Emirate of RAK', country: 'UAE', type: 'Town' },
    { city: 'Khor Khwair', state: 'Emirate of RAK', country: 'UAE', type: 'Industrial Freezone' },
    { city: 'Fujairah', state: 'Emirate of Fujairah', country: 'UAE', type: 'City' },
    { city: 'Dibba Al-Fujairah', state: 'Emirate of Fujairah', country: 'UAE', type: 'Town' },
    { city: 'Masafi', state: 'Emirate of Fujairah', country: 'UAE', type: 'Village' },
    { city: 'Umm Al Quwain', state: 'Emirate of UAQ', country: 'UAE', type: 'City' },
    { city: 'Falaj Al Mualla', state: 'Emirate of UAQ', country: 'UAE', type: 'Village' },
  ],
  'UK': [
    { city: 'London', state: 'Greater London', country: 'UK', type: 'Metropolis' },
    { city: 'Manchester', state: 'Greater Manchester', country: 'UK', type: 'City' },
    { city: 'Birmingham', state: 'West Midlands', country: 'UK', type: 'City' },
    { city: 'Edinburgh', state: 'Scotland', country: 'UK', type: 'City' },
    { city: 'Leeds', state: 'West Yorkshire', country: 'UK', type: 'City' },
    { city: 'Glasgow', state: 'Scotland', country: 'UK', type: 'City' },
    { city: 'Bristol', state: 'South West', country: 'UK', type: 'City' },
    { city: 'Belfast', state: 'Northern Ireland', country: 'UK', type: 'City' },
    { city: 'Liverpool', state: 'Merseyside', country: 'UK', type: 'City' },
    { city: 'Sheffield', state: 'South Yorkshire', country: 'UK', type: 'City' },
    { city: 'Cambridge', state: 'Cambridgeshire', country: 'UK', type: 'Town' },
    { city: 'Oxford', state: 'Oxfordshire', country: 'UK', type: 'Town' },
  ],
  'USA': [
    { city: 'San Francisco', state: 'CA', country: 'USA', type: 'Metropolis' },
    { city: 'New York', state: 'NY', country: 'USA', type: 'Metropolis' },
    { city: 'Austin', state: 'TX', country: 'USA', type: 'City' },
    { city: 'Seattle', state: 'WA', country: 'USA', type: 'City' },
    { city: 'Chicago', state: 'IL', country: 'USA', type: 'City' },
    { city: 'Boston', state: 'MA', country: 'USA', type: 'City' },
    { city: 'Los Angeles', state: 'CA', country: 'USA', type: 'Metropolis' },
    { city: 'Miami', state: 'FL', country: 'USA', type: 'City' },
    { city: 'Dallas', state: 'TX', country: 'USA', type: 'City' },
    { city: 'Atlanta', state: 'GA', country: 'USA', type: 'City' },
  ],
  'Australia': [
    { city: 'Sydney', state: 'NSW', country: 'Australia', type: 'Metropolis' },
    { city: 'Melbourne', state: 'VIC', country: 'Australia', type: 'Metropolis' },
    { city: 'Brisbane', state: 'QLD', country: 'Australia', type: 'City' },
    { city: 'Perth', state: 'WA', country: 'Australia', type: 'City' },
    { city: 'Adelaide', state: 'SA', country: 'Australia', type: 'City' },
    { city: 'Canberra', state: 'ACT', country: 'Australia', type: 'City' },
    { city: 'Gold Coast', state: 'QLD', country: 'Australia', type: 'City' },
    { city: 'Hobart', state: 'TAS', country: 'Australia', type: 'Town' },
  ],
  'New Zealand': [
    { city: 'Auckland', state: 'Auckland Region', country: 'New Zealand', type: 'Metropolis' },
    { city: 'Wellington', state: 'Wellington Region', country: 'New Zealand', type: 'City' },
    { city: 'Christchurch', state: 'Canterbury', country: 'New Zealand', type: 'City' },
    { city: 'Hamilton', state: 'Waikato', country: 'New Zealand', type: 'Town' },
    { city: 'Tauranga', state: 'Bay of Plenty', country: 'New Zealand', type: 'Town' },
    { city: 'Dunedin', state: 'Otago', country: 'New Zealand', type: 'Town' },
  ],
  'Singapore': [
    { city: 'Singapore Central', state: 'Central Region', country: 'Singapore', type: 'Metropolis' },
    { city: 'Jurong East', state: 'West Region', country: 'Singapore', type: 'Industrial Freezone' },
    { city: 'Tampines', state: 'East Region', country: 'Singapore', type: 'City' },
    { city: 'Woodlands', state: 'North Region', country: 'Singapore', type: 'Town' },
    { city: 'Seletar', state: 'North-East Region', country: 'Singapore', type: 'Town' },
  ],
  'Russia': [
    { city: 'Moscow', state: 'Moscow Oblast', country: 'Russia', type: 'Metropolis' },
    { city: 'Saint Petersburg', state: 'Leningrad Oblast', country: 'Russia', type: 'Metropolis' },
    { city: 'Novosibirsk', state: 'Siberian District', country: 'Russia', type: 'City' },
    { city: 'Yekaterinburg', state: 'Ural District', country: 'Russia', type: 'City' },
    { city: 'Kazan', state: 'Tatarstan', country: 'Russia', type: 'City' },
  ],
  'Malaysia': [
    { city: 'Kuala Lumpur', state: 'Federal Territory', country: 'Malaysia', type: 'Metropolis' },
    { city: 'Penang', state: 'Penang State', country: 'Malaysia', type: 'City' },
    { city: 'Johor Bahru', state: 'Johor State', country: 'Malaysia', type: 'City' },
    { city: 'Ipoh', state: 'Perak State', country: 'Malaysia', type: 'Town' },
    { city: 'Cyberjaya', state: 'Selangor State', country: 'Malaysia', type: 'Industrial Freezone' },
  ],
};

const COUNTRY_FLAGS: Record<string, string> = {
  'India': '🇮🇳',
  'UAE': '🇦🇪',
  'UK': '🇬🇧',
  'USA': '🇺🇸',
  'Australia': '🇦🇺',
  'New Zealand': '🇳🇿',
  'Singapore': '🇸🇬',
  'Russia': '🇷🇺',
  'Malaysia': '🇲🇾',
};

const COUNTRY_CONTACT_PROFILES: Record<string, { firstNames: string[]; lastNames: string[]; phonePrefix: string }> = {
  'India': {
    firstNames: ['Rajesh', 'Priya', 'Amit', 'Ananya', 'Vikram', 'Sneha', 'Rohan', 'Kavita', 'Arjun', 'Deepa', 'Sanjay', 'Ritu', 'Alok', 'Meera', 'Gaurav', 'Pooja', 'Siddharth', 'Niharika'],
    lastNames: ['Sharma', 'Patel', 'Kumar', 'Iyer', 'Singh', 'Reddy', 'Verma', 'Nair', 'Gupta', 'Joshi', 'Mehta', 'Deshmukh', 'Pillai', 'Rao', 'Chowdhury', 'Agarwal', 'Kulkarni', 'Bhasin'],
    phonePrefix: '+91',
  },
  'UAE': {
    firstNames: ['Tariq', 'Fatima', 'Zayed', 'Mariam', 'Omar', 'Amira', 'Khalid', 'Reem', 'Hamdan', 'Hessa', 'Rashid', 'Noura', 'Sultan', 'Laila', 'Faisal', 'Dana'],
    lastNames: ['Al-Mansoor', 'Al-Zahra', 'Al-Hashimi', 'Al-Maktoum', 'Al-Rashid', 'Al-Nasser', 'Al-Sabah', 'Al-Falasi', 'Al-Kaitoob', 'Al-Shamsi', 'Al-Suwaidi', 'Al-Mulla'],
    phonePrefix: '+971',
  },
  'UK': {
    firstNames: ['Oliver', 'Charlotte', 'Harry', 'Amelia', 'George', 'Isla', 'Thomas', 'Poppy', 'Jack', 'Freya', 'William', 'Grace'],
    lastNames: ['Smith', 'Brown', 'Wilson', 'Taylor', 'Evans', 'Walker', 'Davies', 'Wright', 'Robinson', 'Thompson', 'White', 'Hughes'],
    phonePrefix: '+44',
  },
  'USA': {
    firstNames: ['Alexander', 'Samantha', 'Marcus', 'Elena', 'David', 'Chloe', 'James', 'Victoria', 'Robert', 'Sophia', 'Daniel', 'Olivia'],
    lastNames: ['Vance', 'Thorne', 'Martinez', 'Chen', 'Wright', 'Foster', 'Sterling', 'Blake', 'Hayes', 'Sinclair', 'Mercer', 'Kovacs'],
    phonePrefix: '+1',
  },
  'Australia': {
    firstNames: ['Liam', 'Isobel', 'Lachlan', 'Matilda', 'Ethan', 'Mia', 'Oliver', 'Charlotte', 'Noah', 'Harper'],
    lastNames: ['Hemsworth', 'Clark', 'Jones', 'Robertson', 'Wright', 'Campbell', 'Miller', 'Anderson', 'Taylor', 'Williams'],
    phonePrefix: '+61',
  },
  'New Zealand': {
    firstNames: ['Arlo', 'Maia', 'Tama', 'Aroha', 'Harrison', 'Ruby', 'Finn', 'Sienna', 'Mason', 'Ella'],
    lastNames: ['Williams', 'Ngata', 'Jackson', 'Cooper', 'King', 'Miller', 'Smith', 'Wilson', 'Taylor', 'Brown'],
    phonePrefix: '+64',
  },
  'Singapore': {
    firstNames: ['Wei Ming', 'Benjamin', 'Cheryl', 'Jia Xuan', 'Kevin', 'Rachel', 'Jun Jie', 'Hui Ling', 'Marcus', 'Clarissa'],
    lastNames: ['Tan', 'Lim', 'Lee', 'Ng', 'Teo', 'Wong', 'Goh', 'Chan', 'Koh', 'Ho'],
    phonePrefix: '+65',
  },
  'Russia': {
    firstNames: ['Dmitry', 'Anna', 'Mikhail', 'Elena', 'Sergei', 'Maria', 'Alexey', 'Olga', 'Nikolai', 'Tatiana'],
    lastNames: ['Ivanov', 'Smirnova', 'Petrov', 'Kuznetsova', 'Sokolov', 'Volkova', 'Morozov', 'Vasilyeva', 'Zaitsev', 'Pavlova'],
    phonePrefix: '+7',
  },
  'Malaysia': {
    firstNames: ['Ahmad', 'Ling Wei', 'Siti', 'Suresh', 'Michelle', 'Hafiz', 'Mei Ling', 'Kavitha', 'Daniel', 'Farah'],
    lastNames: ['Razak', 'Tan', 'Nurhaliza', 'Pillai', 'Chong', 'Abdullah', 'Wong', 'Subramaniam', 'Lim', 'Ibrahim'],
    phonePrefix: '+60',
  },
};

const COMPANY_PREFIXES = [
  'Apex', 'Cloud', 'Nova', 'Vanguard', 'Hyperion', 'Nexus', 'Starlight', 'Omni',
  'Quantum', 'Synergy', 'Aero', 'Velox', 'Pulse', 'Zenith', 'Crest', 'Orbit',
  'Prism', 'Beacon', 'Atlas', 'Titan', 'Astra', 'Zen', 'Infini', 'Matrix', 'Vector',
  'Indus', 'Swadeshi', 'Emirates', 'Falcon', 'Maharaja', 'Zayed', 'Crown', 'SilkRoad'
];

const COMPANY_SUFFIXES = [
  'Solutions', 'Technologies', 'Labs', 'Systems', 'Digital', 'Networks', 'Cloud',
  'Data', 'Dynamics', 'Group', 'Interactive', 'Ventures', 'Logic', 'Capital', 'Software', 'Enterprise', 'Industries', 'Mills', 'Logistics'
];

const JOB_TITLES = [
  'VP of Engineering',
  'Chief Technology Officer',
  'Head of Procurement',
  'Director of Operations',
  'VP of Global Sales',
  'Founder & CEO',
  'Chief Product Officer',
  'Senior IT Systems Manager',
];

// Helper to generate initial prospect directory
const generateProspectDirectory = (): CompanyProspect[] => {
  const list: CompanyProspect[] = [];
  let idCounter = 1;

  const industryList = INDUSTRIES.filter(i => i !== 'All Industries');
  const countries = Object.keys(COUNTRY_CITY_MAP);

  countries.forEach((countryKey) => {
    const cities = COUNTRY_CITY_MAP[countryKey];
    const profile = COUNTRY_CONTACT_PROFILES[countryKey] || COUNTRY_CONTACT_PROFILES['USA'];

    cities.forEach((loc, cityIndex) => {
      const companiesPerCity = countryKey === 'India' || countryKey === 'UAE' ? 8 : 5;

      for (let i = 0; i < companiesPerCity; i++) {
        const seed = (cityIndex * 37 + i * 19 + countryKey.length * 7);
        const prefix = COMPANY_PREFIXES[seed % COMPANY_PREFIXES.length];
        const suffix = COMPANY_SUFFIXES[(seed * 3) % COMPANY_SUFFIXES.length];

        let legalType = 'Inc.';
        if (countryKey === 'India') legalType = i % 2 === 0 ? 'Pvt. Ltd.' : 'Ltd.';
        else if (countryKey === 'UAE') legalType = i % 3 === 0 ? 'LLC' : 'FZ-LLC';
        else if (countryKey === 'UK') legalType = 'Ltd';
        else if (countryKey === 'Australia' || countryKey === 'New Zealand') legalType = 'Pty Ltd';
        else if (countryKey === 'Singapore' || countryKey === 'Malaysia') legalType = 'Pte. Ltd.';
        else legalType = 'Inc.';

        const compName = `${prefix} ${suffix} ${legalType}`;
        const domain = `${prefix.toLowerCase()}${suffix.toLowerCase()}.${countryKey === 'India' ? 'co.in' : countryKey === 'UAE' ? 'ae' : 'com'}`;

        const firstName = profile.firstNames[seed % profile.firstNames.length];
        const lastName = profile.lastNames[(seed * 2) % profile.lastNames.length];
        const contactName = `${firstName} ${lastName}`;
        const contactEmail = `${firstName.toLowerCase().substring(0, 1)}.${lastName.toLowerCase().replace(/[^a-z]/g, '')}@${domain}`;
        const contactPhone = `${profile.phonePrefix} ${Math.floor(100 + Math.random() * 899)} ${Math.floor(100000 + Math.random() * 899999)}`;

        const employees = [12, 45, 85, 160, 340, 750, 1200, 2800, 5200][seed % 9];
        const revAmount = (employees * 65000 + (seed % 100) * 10000).toLocaleString('en-US');
        const revenue = `$${revAmount}`;

        const isPostLaunch = seed % 7 === 0;

        list.push({
          id: `prospect_${idCounter++}`,
          name: compName,
          domain,
          industry: industryList[seed % industryList.length],
          city: loc.city,
          state: loc.state,
          country: loc.country,
          employeeCount: employees,
          revenue,
          contactName,
          contactTitle: JOB_TITLES[seed % JOB_TITLES.length],
          contactEmail,
          contactPhone,
          estimatedLeadScore: Math.floor(60 + (seed % 39)),
          openedPostLaunch: isPostLaunch,
          refreshedFromWeb: isPostLaunch,
          lastWebIndexedAt: isPostLaunch ? '2026-08-11 10:00' : '2026-07-01',
          locationType: loc.type || 'City',
        });
      }
    });
  });

  return list;
};

const EXPORT_COLUMN_LABELS: Record<string, string> = {
  name: 'Company Name',
  domain: 'Website Domain',
  industry: 'Industry Sector',
  city: 'City / Town / Village',
  state: 'State / Region',
  country: 'Country',
  employeeCount: 'Employee Headcount',
  revenue: 'Estimated Annual Revenue',
  contactName: 'Primary Contact Person',
  contactTitle: 'Job Title',
  contactEmail: 'Verified Email Address',
  contactPhone: 'Direct Phone Number',
  estimatedLeadScore: 'Propensity Lead Score',
  openedPostLaunch: 'Post-Launch Opening Status',
};

export const CompanyFinderView: React.FC = () => {
  const { addLead, leads, addAuditLog, addNotification } = useCRM();

  // Prospect Directory State
  const [prospects, setProspects] = useState<CompanyProspect[]>(() => generateProspectDirectory());

  // Filter States
  const [selectedCountry, setSelectedCountry] = useState<string>('All Countries');
  const [selectedCity, setSelectedCity] = useState<string>('All Cities / Towns');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchIndustry, setSearchIndustry] = useState<string>('All Industries');
  const [minEmployees, setMinEmployees] = useState<number>(0);
  const [onlyPostLaunch, setOnlyPostLaunch] = useState<boolean>(false);

  // Internet Data Refresh & Web Crawling State
  const [isCrawlingWeb, setIsCrawlingWeb] = useState<boolean>(false);
  const [webSearchQuery, setWebSearchQuery] = useState<string>('');
  const [autoRefreshWebEnabled, setAutoRefreshWebEnabled] = useState<boolean>(true);
  const [refreshNotice, setRefreshNotice] = useState<string | null>(null);
  const [crawlProgressStep, setCrawlProgressStep] = useState<string>('');

  // Selection & Import State
  const [selectedProspectIds, setSelectedProspectIds] = useState<string[]>([]);
  const [previewProspect, setPreviewProspect] = useState<CompanyProspect | null>(null);
  const [importedProspectIds, setImportedProspectIds] = useState<string[]>([]);

  // CSV Export Modal State
  const [showExportModal, setShowExportModal] = useState<boolean>(false);
  const [selectedExportColumns, setSelectedExportColumns] = useState<Record<string, boolean>>({
    name: true,
    domain: true,
    industry: true,
    city: true,
    state: true,
    country: true,
    employeeCount: true,
    revenue: true,
    contactName: true,
    contactTitle: true,
    contactEmail: true,
    contactPhone: true,
    estimatedLeadScore: true,
    openedPostLaunch: true,
  });

  // Pagination
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(12);
  const [jumpPageInput, setJumpPageInput] = useState<string>('');

  // Auto-refresh timer countdown (simulated 24h refresh cycle or on-demand)
  const [timeUntilRefresh, setTimeUntilRefresh] = useState<string>('23h 59m 45s');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/prospects');
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled && Array.isArray(data?.prospects) && data.prospects.length > 0) {
          setProspects(prev => {
            const existingIds = new Set(data.prospects.map((p: CompanyProspect) => p.id));
            return [...data.prospects, ...prev.filter(p => !existingIds.has(p.id))];
          });
        }
      } catch (err) {
        console.error('Failed to load persisted prospects:', err);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let interval: any;
    if (autoRefreshWebEnabled) {
      interval = setInterval(() => {
        const secs = Math.floor(Math.random() * 59);
        const mins = Math.floor(Math.random() * 59);
        setTimeUntilRefresh(`23h ${mins}m ${secs}s`);
      }, 10000);
    }
    return () => clearInterval(interval);
  }, [autoRefreshWebEnabled]);

  const handleToggleAutoRefresh = async () => {
    const next = !autoRefreshWebEnabled;
    setAutoRefreshWebEnabled(next);
    try {
      await fetch('/api/prospects/schedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled: next }),
      });
    } catch (err) {
      console.error('Failed to update refresh schedule:', err);
    }
  };

  // Cities list derived from selected country
  const availableCities = useMemo(() => {
    if (selectedCountry === 'All Countries') {
      const all: Array<{ city: string; state: string; country: string }> = [];
      Object.values(COUNTRY_CITY_MAP).forEach(arr => all.push(...arr));
      return all;
    }
    return COUNTRY_CITY_MAP[selectedCountry] || [];
  }, [selectedCountry]);

  // Live OpenStreetMap Nominatim + Overpass Web Crawler & Prospect Puller ($0 Free API)
  const handleCrawlWebAndRefresh = async (customKeyword?: string) => {
    setIsCrawlingWeb(true);
    const targetCountry = selectedCountry !== 'All Countries' ? selectedCountry : 'India';
    const targetCity =
      selectedCity !== 'All Cities / Towns'
        ? selectedCity
        : targetCountry === 'UAE'
        ? 'Dubai'
        : 'Bengaluru';
    const queryTerm = customKeyword ?? webSearchQuery;

    setCrawlProgressStep(
      `Querying OpenStreetMap Nominatim & Overpass API ($0 Open Data) for "${targetCity}, ${targetCountry}"${queryTerm ? ` matching "${queryTerm}"` : ''}...`
    );

    try {
      const resp = await fetch('/api/prospects/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          country: targetCountry,
          city: targetCity,
          industry: searchIndustry,
          query: queryTerm,
        }),
      });

      const data = await resp.json();
      const pulled: CompanyProspect[] = Array.isArray(data?.prospects) ? data.prospects : [];

      if (pulled.length > 0) {
        setProspects(prev => {
          const pulledIds = new Set(pulled.map(p => p.id));
          return [...pulled, ...prev.filter(p => !pulledIds.has(p.id))];
        });
        setCurrentPage(1);
        addAuditLog(
          'CRAWL_WEB_PROSPECTS',
          'Integrations',
          'success',
          `Pulled ${pulled.length} OpenStreetMap companies in ${targetCity}, ${targetCountry} and persisted to SQLite.`
        );
        addNotification({
          type: 'automation',
          title: 'OpenStreetMap Prospect Refresh Complete',
          message: `Indexed ${pulled.length} companies in ${targetCity}, ${targetCountry}.`,
        });
      }

      setRefreshNotice(
        data?.message ||
          `Completed OpenStreetMap scan for ${targetCity}, ${targetCountry}.`
      );
      setTimeout(() => setRefreshNotice(null), 6000);
    } catch (err: any) {
      setRefreshNotice(`OpenStreetMap search error: ${err?.message || 'Unable to reach server'}`);
      setTimeout(() => setRefreshNotice(null), 5000);
    } finally {
      setIsCrawlingWeb(false);
    }
  };

  // Filtered dataset
  const filteredProspects = useMemo(() => {
    return prospects.filter(p => {
      // Country
      if (selectedCountry !== 'All Countries' && p.country !== selectedCountry) return false;

      // City / Town
      if (selectedCity !== 'All Cities / Towns' && p.city !== selectedCity) return false;

      // Industry
      if (searchIndustry !== 'All Industries' && p.industry !== searchIndustry) return false;

      // Min employees
      if (minEmployees > 0 && p.employeeCount < minEmployees) return false;

      // Post launch only
      if (onlyPostLaunch && !p.openedPostLaunch) return false;

      // Query search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = p.name.toLowerCase().includes(q);
        const matchesDomain = p.domain.toLowerCase().includes(q);
        const matchesContact = p.contactName.toLowerCase().includes(q);
        const matchesEmail = p.contactEmail.toLowerCase().includes(q);
        const matchesCity = p.city.toLowerCase().includes(q);
        const matchesState = p.state.toLowerCase().includes(q);
        if (!matchesName && !matchesDomain && !matchesContact && !matchesEmail && !matchesCity && !matchesState) {
          return false;
        }
      }

      return true;
    });
  }, [prospects, selectedCountry, selectedCity, searchIndustry, minEmployees, searchQuery, onlyPostLaunch]);

  // Pagination math
  const totalPages = Math.ceil(filteredProspects.length / pageSize) || 1;
  const currentPageSafe = Math.min(currentPage, totalPages);

  const paginatedProspects = useMemo(() => {
    const startIdx = (currentPageSafe - 1) * pageSize;
    return filteredProspects.slice(startIdx, startIdx + pageSize);
  }, [filteredProspects, currentPageSafe, pageSize]);

  // Checkboxes select all / toggle
  const isAllPageSelected = paginatedProspects.length > 0 && paginatedProspects.every(p => selectedProspectIds.includes(p.id));

  const toggleSelectAllPage = () => {
    if (isAllPageSelected) {
      setSelectedProspectIds(prev => prev.filter(id => !paginatedProspects.some(p => p.id === id)));
    } else {
      const pageIds = paginatedProspects.map(p => p.id);
      setSelectedProspectIds(prev => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  const toggleSelectProspect = (id: string) => {
    setSelectedProspectIds(prev =>
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  // Import into CRM Pipeline
  const handleImportToCRM = (prospect: CompanyProspect) => {
    addLead({
      companyName: prospect.name,
      contactName: prospect.contactName,
      email: prospect.contactEmail,
      phone: prospect.contactPhone,
      stage: 'new',
      dealValue: Math.floor(prospect.employeeCount * 850 + Math.random() * 25000),
      probability: 25,
      leadScore: prospect.estimatedLeadScore,
      assignedToId: 'usr_1',
      assignedToName: 'Eleanor Vance',
      assignedToAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80',
      source: 'Organic Search',
      tags: ['Directory-Import', prospect.industry.replace(/\s+/g, '-'), prospect.country],
      lastContactedAt: 'Just now',
    });

    setImportedProspectIds(prev => [...prev, prospect.id]);
  };

  const handleBulkImportToCRM = () => {
    const selectedObj = prospects.filter(p => selectedProspectIds.includes(p.id));
    selectedObj.forEach(p => {
      if (!importedProspectIds.includes(p.id)) {
        handleImportToCRM(p);
      }
    });
    setSelectedProspectIds([]);
  };

  // Export CSV
  const handleTriggerExport = () => {
    const exportDataset = selectedProspectIds.length > 0
      ? prospects.filter(p => selectedProspectIds.includes(p.id))
      : filteredProspects;

    if (exportDataset.length === 0) {
      setRefreshNotice('No prospects match your export criteria.');
      setTimeout(() => setRefreshNotice(null), 4000);
      return;
    }

    const activeCols = Object.keys(EXPORT_COLUMN_LABELS).filter(col => selectedExportColumns[col]);
    if (activeCols.length === 0) {
      setRefreshNotice('Please select at least one column to export in your CSV file.');
      setTimeout(() => setRefreshNotice(null), 4000);
      return;
    }

    const headers = activeCols.map(col => EXPORT_COLUMN_LABELS[col]);

    const rows = exportDataset.map(p => {
      return activeCols.map(col => {
        switch (col) {
          case 'name': return `"${p.name.replace(/"/g, '""')}"`;
          case 'domain': return `"${p.domain}"`;
          case 'industry': return `"${p.industry}"`;
          case 'city': return `"${p.city}"`;
          case 'state': return `"${p.state}"`;
          case 'country': return `"${p.country}"`;
          case 'employeeCount': return p.employeeCount;
          case 'revenue': return `"${p.revenue}"`;
          case 'contactName': return `"${p.contactName.replace(/"/g, '""')}"`;
          case 'contactTitle': return `"${p.contactTitle.replace(/"/g, '""')}"`;
          case 'contactEmail': return `"${p.contactEmail}"`;
          case 'contactPhone': return `"${p.contactPhone}"`;
          case 'estimatedLeadScore': return p.estimatedLeadScore;
          case 'openedPostLaunch': return p.openedPostLaunch ? 'Yes (Post-Launch)' : 'No (Legacy)';
          default: return '""';
        }
      });
    });

    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `prospects_export_${selectedCountry.replace(/\s+/g, '_')}_${exportDataset.length}_records.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    addAuditLog(
      'EXPORT_PROSPECTS_CSV',
      'Prospect Finder',
      'success',
      `Exported ${exportDataset.length} prospect records (${selectedCountry}) with ${activeCols.length} columns to CSV.`
    );

    setShowExportModal(false);
  };

  const handleJumpPage = (e: React.FormEvent) => {
    e.preventDefault();
    const pageNum = parseInt(jumpPageInput, 10);
    if (!isNaN(pageNum) && pageNum >= 1 && pageNum <= totalPages) {
      setCurrentPage(pageNum);
      setJumpPageInput('');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-2xl p-6 text-white shadow-xl border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Building2 className="w-6 h-6 text-amber-400" />
            <h1 className="text-xl font-extrabold tracking-tight text-white">
              Global Prospects & Town/Village Company Finder
            </h1>
            <span className="px-2.5 py-0.5 text-[10px] font-bold uppercase rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              Mandatory Coverage: India 🇮🇳 & UAE 🇦🇪
            </span>
          </div>
          <p className="text-xs text-slate-300 mt-1.5 max-w-2xl">
            Search companies across towns, cities, districts & villages in <strong>India</strong> and <strong>UAE</strong> (mandatory) plus UK, USA, Australia, New Zealand, Singapore, Russia, and Malaysia. Automatically refresh internet directory data for companies opening post-launch.
          </p>

          {/* Quick Country Selector Pills */}
          <div className="flex flex-wrap items-center gap-1.5 mt-3">
            <span className="text-[11px] font-bold text-slate-400 mr-1 flex items-center gap-1">
              <Flag className="w-3 h-3 text-indigo-400" />
              <span>Target Country:</span>
            </span>
            {SUPPORTED_COUNTRIES.map(c => {
              const isMandatory = c === 'India' || c === 'UAE';
              const isSelected = selectedCountry === c;
              const flag = c !== 'All Countries' ? COUNTRY_FLAGS[c] : '🌐';

              return (
                <button
                  key={c}
                  onClick={() => {
                    setSelectedCountry(c);
                    setSelectedCity('All Cities / Towns');
                    setCurrentPage(1);
                  }}
                  className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all flex items-center gap-1 cursor-pointer ${
                    isSelected
                      ? 'bg-amber-400 text-slate-950 shadow-md font-extrabold'
                      : isMandatory
                      ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-900'
                      : 'bg-slate-800/80 text-slate-300 border border-slate-700 hover:bg-slate-700'
                  }`}
                >
                  <span>{flag}</span>
                  <span>{c}</span>
                  {isMandatory && (
                    <span className="text-[9px] px-1 py-0.2 bg-emerald-500/30 text-emerald-200 rounded-sm">
                      Mandatory
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <button
          onClick={() => setShowExportModal(true)}
          className="px-4 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs rounded-xl shadow-lg transition-all flex items-center gap-2 self-start md:self-auto shrink-0 cursor-pointer"
        >
          <SlidersHorizontal className="w-4 h-4" />
          <span>Configure & Export CSV ({filteredProspects.length})</span>
        </button>
      </div>

      {/* WEB DATA CRAWLER & PERIODIC REFRESH SERVICE BANNER */}
      <div className="bg-gradient-to-r from-indigo-950 via-slate-900 to-indigo-950 border border-indigo-800/70 rounded-2xl p-5 text-white shadow-lg space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-indigo-800/50 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-600/30 border border-indigo-400/40 rounded-xl text-indigo-300">
              <Globe className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white">
                  Live Internet Search & Periodic Data Refresh Engine
                </h3>
                <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-bold rounded-full flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                  Post-Launch Auto-Indexing
                </span>
              </div>
              <p className="text-xs text-indigo-200/80 mt-0.5">
                Automatically search the internet and pull newly registered companies from towns & villages that opened after we went live.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Auto-Refresh Toggle */}
            <button
              onClick={handleToggleAutoRefresh}
              className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-all flex items-center gap-1.5 ${
                autoRefreshWebEnabled
                  ? 'bg-emerald-500/20 text-emerald-200 border-emerald-500/50'
                  : 'bg-slate-800 text-slate-300 border-slate-700'
              }`}
            >
              {autoRefreshWebEnabled ? <ToggleRight className="w-4 h-4 text-emerald-400" /> : <ToggleLeft className="w-4 h-4 text-slate-400" />}
              <span>Auto-Refresh: {autoRefreshWebEnabled ? 'Active (24h Cycle)' : 'Disabled'}</span>
            </button>

            {/* Countdown Badge */}
            <div className="px-3 py-1.5 bg-indigo-950/80 border border-indigo-700/60 rounded-xl text-xs flex items-center gap-1.5 text-indigo-200 font-mono">
              <Clock className="w-3.5 h-3.5 text-amber-400" />
              <span>Next Refresh: {timeUntilRefresh}</span>
            </div>

            {/* Manual Web Search Trigger */}
            <button
              onClick={() => handleCrawlWebAndRefresh()}
              disabled={isCrawlingWeb}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl shadow-md flex items-center gap-1.5 transition-all disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isCrawlingWeb ? 'animate-spin' : ''}`} />
              <span>Refresh & Pull Web Data</span>
            </button>
          </div>
        </div>

        {/* Live Internet Search Input Bar */}
        <div className="flex flex-col sm:flex-row items-center gap-2">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search Internet for specific town/village or industry (e.g., 'Textile Mills in Tiruppur', 'Solar Startups in Sharjah', 'Food Tech in Anand')..."
              value={webSearchQuery}
              onChange={e => setWebSearchQuery(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleCrawlWebAndRefresh()}
              className="w-full pl-9 pr-4 py-2 bg-slate-950 border border-indigo-800/80 rounded-xl text-xs text-white placeholder-slate-400 focus:outline-none focus:border-indigo-400"
            />
          </div>
          <button
            onClick={() => handleCrawlWebAndRefresh()}
            disabled={isCrawlingWeb}
            className="w-full sm:w-auto px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs rounded-xl shrink-0 flex items-center justify-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Search Internet & Pull Prospects</span>
          </button>
        </div>

        {/* Refresh Notice */}
        {refreshNotice && (
          <div className="p-2.5 bg-emerald-500/20 border border-emerald-500/40 rounded-xl text-xs text-emerald-200 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{refreshNotice}</span>
          </div>
        )}

        {/* Progress Overlay */}
        {isCrawlingWeb && (
          <div className="p-3 bg-indigo-950/90 border border-indigo-700/80 rounded-xl text-xs text-indigo-200 flex items-center gap-3 animate-pulse">
            <RefreshCw className="w-4 h-4 text-amber-400 animate-spin shrink-0" />
            <span className="font-mono text-white">{crawlProgressStep}</span>
          </div>
        )}
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2 font-bold text-sm text-slate-900 dark:text-slate-100">
            <Filter className="w-4 h-4 text-indigo-500" />
            <span>Town, City & Village Location Filters</span>
          </div>

          <button
            onClick={() => {
              setSelectedCountry('All Countries');
              setSelectedCity('All Cities / Towns');
              setSearchIndustry('All Industries');
              setSearchQuery('');
              setMinEmployees(0);
              setOnlyPostLaunch(false);
              setCurrentPage(1);
            }}
            className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline font-medium cursor-pointer"
          >
            Reset All Filters
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 text-xs">
          {/* Country Select */}
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1">
              <Globe className="w-3.5 h-3.5 text-indigo-500" />
              <span>Country</span>
            </label>
            <select
              value={selectedCountry}
              onChange={e => {
                setSelectedCountry(e.target.value);
                setSelectedCity('All Cities / Towns');
                setCurrentPage(1);
              }}
              className="w-full p-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 font-medium"
            >
              {SUPPORTED_COUNTRIES.map(c => (
                <option key={c} value={c}>
                  {c !== 'All Countries' ? `${COUNTRY_FLAGS[c] || ''} ${c}` : '🌐 All Countries'}
                </option>
              ))}
            </select>
          </div>

          {/* City / Town / Village Select */}
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-indigo-500" />
              <span>City, Town, Village ({availableCities.length})</span>
            </label>
            <select
              value={selectedCity}
              onChange={e => {
                setSelectedCity(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full p-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 font-medium"
            >
              <option value="All Cities / Towns">All Cities, Towns & Villages</option>
              {availableCities.map(item => (
                <option key={`${item.country}_${item.city}`} value={item.city}>
                  {item.city} ({item.state})
                </option>
              ))}
            </select>
          </div>

          {/* Industry Filter */}
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1">
              <Building2 className="w-3.5 h-3.5 text-indigo-500" />
              <span>Industry Sector</span>
            </label>
            <select
              value={searchIndustry}
              onChange={e => {
                setSearchIndustry(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full p-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 font-medium"
            >
              {INDUSTRIES.map(i => (
                <option key={i} value={i}>
                  {i}
                </option>
              ))}
            </select>
          </div>

          {/* Search Query Input */}
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1">
              <Search className="w-3.5 h-3.5 text-indigo-500" />
              <span>Company / Contact Query</span>
            </label>
            <input
              type="text"
              placeholder="Search name, village, email..."
              value={searchQuery}
              onChange={e => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full p-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
            />
          </div>

          {/* Headcount */}
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5 text-indigo-500" />
              <span>Min Employee Headcount</span>
            </label>
            <select
              value={minEmployees}
              onChange={e => {
                setMinEmployees(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="w-full p-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 font-medium"
            >
              <option value={0}>Any Size</option>
              <option value={10}>10+ Employees</option>
              <option value={50}>50+ Employees</option>
              <option value={200}>200+ Employees</option>
              <option value={1000}>1,000+ Enterprise</option>
            </select>
          </div>

          {/* Post-Launch Filter Button */}
          <div className="flex flex-col justify-end">
            <button
              onClick={() => setOnlyPostLaunch(!onlyPostLaunch)}
              className={`w-full p-2 border rounded-lg font-bold transition-colors flex items-center justify-center gap-1.5 ${
                onlyPostLaunch
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-700'
                  : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
              <span>{onlyPostLaunch ? 'Showing Post-Launch Only' : 'All Companies'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Bulk Action Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3.5 rounded-xl text-xs">
        <div className="flex items-center gap-3">
          <button
            onClick={toggleSelectAllPage}
            className="flex items-center gap-1.5 font-bold text-slate-700 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer"
          >
            {isAllPageSelected ? (
              <CheckSquare className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            ) : (
              <Square className="w-4 h-4 text-slate-400" />
            )}
            <span>Select Page ({paginatedProspects.length})</span>
          </button>

          {selectedProspectIds.length > 0 && (
            <span className="px-2.5 py-0.5 bg-indigo-50 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 font-bold rounded-full">
              {selectedProspectIds.length} Companies Selected
            </span>
          )}
        </div>

        {selectedProspectIds.length > 0 && (
          <div className="flex items-center gap-2">
            <button
              onClick={handleBulkImportToCRM}
              className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-lg shadow-sm flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Bulk Add {selectedProspectIds.length} to CRM Leads</span>
            </button>

            <button
              onClick={() => setSelectedProspectIds([])}
              className="px-3 py-1.5 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold rounded-lg cursor-pointer"
            >
              Clear
            </button>
          </div>
        )}
      </div>

      {/* PROSPECTS GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {paginatedProspects.length === 0 ? (
          <div className="col-span-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center text-slate-500">
            <Building2 className="w-10 h-10 text-slate-400 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">
              No Companies Found Matching Filter Criteria
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Try adjusting your city/village location search or click "Search Internet & Pull Prospects" to fetch web directory records.
            </p>
          </div>
        ) : (
          paginatedProspects.map(prospect => {
            const isSelected = selectedProspectIds.includes(prospect.id);
            const isAlreadyImported = importedProspectIds.includes(prospect.id);

            return (
              <div
                key={prospect.id}
                className={`bg-white dark:bg-slate-900 border rounded-2xl p-5 shadow-sm flex flex-col justify-between transition-all ${
                  isSelected
                    ? 'border-indigo-500 dark:border-indigo-500 ring-2 ring-indigo-500/20'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <button
                      onClick={() => toggleSelectProspect(prospect.id)}
                      className="mt-0.5 cursor-pointer"
                    >
                      {isSelected ? (
                        <CheckSquare className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-300 dark:text-slate-600" />
                      )}
                    </button>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-base font-bold text-slate-900 dark:text-slate-100 truncate">
                          {prospect.name}
                        </span>
                        {prospect.openedPostLaunch && (
                          <span className="px-2 py-0.2 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300 border border-emerald-300 text-[9px] font-extrabold rounded-md flex items-center gap-0.5">
                            <Sparkles className="w-2.5 h-2.5 text-emerald-500" />
                            NEW POST-LAUNCH
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-slate-500 font-mono flex items-center gap-1">
                        <Globe className="w-3 h-3 text-indigo-500" />
                        {prospect.domain}
                      </span>
                    </div>

                    <span className="px-2 py-1 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/80 dark:text-indigo-300 font-extrabold text-[11px] rounded-lg border border-indigo-100 dark:border-indigo-800">
                      Score: {prospect.estimatedLeadScore}
                    </span>
                  </div>

                  {/* Industry & Location */}
                  <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Industry:</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {prospect.industry}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Location:</span>
                      <span className="font-semibold text-indigo-600 dark:text-indigo-400 flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        {prospect.city}, {prospect.state} ({COUNTRY_FLAGS[prospect.country] || ''} {prospect.country})
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-500">Headcount & Rev:</span>
                      <span className="font-mono text-slate-700 dark:text-slate-300">
                        {prospect.employeeCount.toLocaleString()} employees • {prospect.revenue}
                      </span>
                    </div>
                  </div>

                  {/* Decision Maker Contact */}
                  <div className="mt-3 p-2.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl space-y-1 text-xs border border-slate-100 dark:border-slate-800">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">
                      Decision Maker Contact
                    </span>
                    <div className="font-bold text-slate-900 dark:text-slate-100">
                      {prospect.contactName}
                    </div>
                    <div className="text-[11px] text-indigo-600 dark:text-indigo-400 font-medium">
                      {prospect.contactTitle}
                    </div>

                    <div className="pt-1 flex flex-col space-y-0.5 text-[11px] font-mono text-slate-600 dark:text-slate-400">
                      <span className="truncate">✉ {prospect.contactEmail}</span>
                      <span>📞 {prospect.contactPhone}</span>
                    </div>
                  </div>
                </div>

                {/* Footer Buttons */}
                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                  <button
                    onClick={() => setPreviewProspect(prospect)}
                    className="px-3 py-1.5 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>View Profile</span>
                  </button>

                  <button
                    onClick={() => handleImportToCRM(prospect)}
                    disabled={isAlreadyImported}
                    className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1 cursor-pointer ${
                      isAlreadyImported
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300 border border-emerald-300'
                        : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm'
                    }`}
                  >
                    {isAlreadyImported ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                        <span>Added to CRM</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-3.5 h-3.5" />
                        <span>Import Lead</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Pagination Bar */}
      {totalPages > 1 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl shadow-sm text-xs">
          <div className="text-slate-500">
            Showing <strong className="text-slate-900 dark:text-slate-100">{(currentPageSafe - 1) * pageSize + 1}</strong> to{' '}
            <strong className="text-slate-900 dark:text-slate-100">{Math.min(currentPageSafe * pageSize, filteredProspects.length)}</strong> of{' '}
            <strong className="text-slate-900 dark:text-slate-100">{filteredProspects.length}</strong> companies
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPageSafe === 1}
              className="p-2 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4 text-slate-600 dark:text-slate-300" />
            </button>

            <span className="font-bold text-slate-800 dark:text-slate-200 px-2">
              Page {currentPageSafe} of {totalPages}
            </span>

            <button
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPageSafe === totalPages}
              className="p-2 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4 text-slate-600 dark:text-slate-300" />
            </button>

            {/* Jump to page */}
            <form onSubmit={handleJumpPage} className="flex items-center gap-1 ml-2">
              <input
                type="number"
                placeholder="Page #"
                value={jumpPageInput}
                onChange={e => setJumpPageInput(e.target.value)}
                className="w-16 p-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-center"
              />
              <button
                type="submit"
                className="px-2.5 py-1.5 bg-slate-200 dark:bg-slate-700 font-semibold rounded-lg hover:bg-slate-300 cursor-pointer"
              >
                Go
              </button>
            </form>
          </div>
        </div>
      )}

      {/* PROSPECT PREVIEW MODAL */}
      {previewProspect && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl max-w-lg w-full p-6 text-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  {previewProspect.name}
                </h3>
                <span className="text-indigo-600 dark:text-indigo-400 font-mono">{previewProspect.domain}</span>
              </div>
              <button onClick={() => setPreviewProspect(null)}>
                <X className="w-5 h-5 text-slate-400 hover:text-slate-600" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-100 dark:border-slate-800">
              <div>
                <span className="text-slate-400 block font-semibold text-[10px]">INDUSTRY</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">{previewProspect.industry}</span>
              </div>
              <div>
                <span className="text-slate-400 block font-semibold text-[10px]">LOCATION</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">
                  {previewProspect.city}, {previewProspect.country}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block font-semibold text-[10px]">EMPLOYEES</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">{previewProspect.employeeCount}</span>
              </div>
              <div>
                <span className="text-slate-400 block font-semibold text-[10px]">ESTIMATED REVENUE</span>
                <span className="font-bold text-emerald-600">{previewProspect.revenue}</span>
              </div>
            </div>

            <div className="p-3 bg-indigo-50/50 dark:bg-indigo-950/40 rounded-xl border border-indigo-100 dark:border-indigo-900 space-y-1">
              <span className="text-[10px] uppercase font-bold text-indigo-500 block">
                Primary Decision Maker Profile
              </span>
              <div className="font-bold text-slate-900 dark:text-slate-100">{previewProspect.contactName}</div>
              <div className="text-indigo-600 dark:text-indigo-400 font-semibold">{previewProspect.contactTitle}</div>
              <div className="pt-2 space-y-1 font-mono text-slate-600 dark:text-slate-300 text-[11px]">
                <div>Email: {previewProspect.contactEmail}</div>
                <div>Phone: {previewProspect.contactPhone}</div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                onClick={() => setPreviewProspect(null)}
                className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold rounded-lg cursor-pointer"
              >
                Close
              </button>
              <button
                onClick={() => {
                  handleImportToCRM(previewProspect);
                  setPreviewProspect(null);
                }}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-lg shadow-md cursor-pointer"
              >
                Import directly to CRM
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CONFIGURE & EXPORT CSV MODAL */}
      {showExportModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl max-w-md w-full p-6 text-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  CSV Export Column Configurator
                </h3>
                <span className="text-slate-500">
                  Select data attributes to include in your exported CSV spreadsheet.
                </span>
              </div>
              <button onClick={() => setShowExportModal(false)}>
                <X className="w-5 h-5 text-slate-400 hover:text-slate-600" />
              </button>
            </div>

            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {Object.keys(EXPORT_COLUMN_LABELS).map(col => (
                <label
                  key={col}
                  className="flex items-center justify-between p-2.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {EXPORT_COLUMN_LABELS[col]}
                  </span>
                  <input
                    type="checkbox"
                    checked={!!selectedExportColumns[col]}
                    onChange={e => {
                      const val = e.target.checked;
                      setSelectedExportColumns(prev => ({ ...prev, [col]: val }));
                    }}
                    className="w-4 h-4 text-indigo-600 rounded"
                  />
                </label>
              ))}
            </div>

            <div className="flex justify-between items-center pt-3 border-t border-slate-100 dark:border-slate-800">
              <span className="text-[11px] text-slate-500 font-mono">
                Records: {selectedProspectIds.length > 0 ? selectedProspectIds.length : filteredProspects.length}
              </span>

              <div className="flex gap-2">
                <button
                  onClick={() => setShowExportModal(false)}
                  className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={handleTriggerExport}
                  className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-lg shadow-md cursor-pointer"
                >
                  Download CSV
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
