import React, { useEffect, useRef, useState } from 'react';
import { isPointInBalagtas } from '../data/balagtasBoundary';
import { apiRequest } from '../api/client';

const SEARCH_DELAY_MS = 450;
const MIN_REQUEST_INTERVAL_MS = 1100;
// Keep typed searches fair-use friendly and reuse common address lookups.
const SEARCH_CACHE = new Map();

const pointFromFeature = (feature) => {
  const [longitude, latitude] = feature?.geometry?.coordinates || [];
  const point = { latitude: Number(latitude), longitude: Number(longitude) };
  return Number.isFinite(point.latitude) && Number.isFinite(point.longitude) && isPointInBalagtas(point)
    ? point
    : null;
};

const labelFromProperties = (properties = {}) => {
  const street = [properties.housenumber, properties.street].filter(Boolean).join(' ');
  const primary = properties.name || street || properties.district || properties.city || properties.county;
  const secondary = [street, properties.district, properties.city, properties.county, properties.state]
    .filter((part, index, parts) => part && part !== primary && parts.indexOf(part) === index);
  return [primary, ...secondary].filter(Boolean).join(', ');
};

const SearchIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="10.8" cy="10.8" r="6.3" />
    <path d="m15.5 15.5 4.2 4.2" />
  </svg>
);

export default function CenterAddressSearch({ value, onChange, onSelect, error }) {
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [chosenLabel, setChosenLabel] = useState('');
  const lastRequestAt = useRef(0);
  const inputId = 'center-location-search';
  const listId = 'center-location-suggestions';
  const query = (value || '').trim();
  const shouldShowSuggestions = isOpen && query.length >= 3 && query !== chosenLabel;

  useEffect(() => {
    if (!isOpen || query.length < 3 || query === chosenLabel) {
      setLoading(false);
      setSearchError('');
      return undefined;
    }

    if (SEARCH_CACHE.has(query)) {
      setSuggestions(SEARCH_CACHE.get(query));
      setLoading(false);
      setSearchError('');
      return undefined;
    }

    const controller = new AbortController();
    const waitForDebounce = SEARCH_DELAY_MS;
    const waitForRateLimit = Math.max(0, MIN_REQUEST_INTERVAL_MS - (Date.now() - lastRequestAt.current));
    const timeout = window.setTimeout(async () => {
      lastRequestAt.current = Date.now();
      setLoading(true);
      setSearchError('');
      setSuggestions([]);

      try {
        const data = await apiRequest('map/address-suggestions', {
          query: { q: query },
          signal: controller.signal,
          timeoutMs: 10000,
        });
        if (controller.signal.aborted) return;
        const nextSuggestions = (Array.isArray(data.features) ? data.features : [])
          .map((feature) => {
            const point = pointFromFeature(feature);
            const label = labelFromProperties(feature.properties);
            return point && label ? {
              id: `${feature.properties?.osm_type || 'place'}-${feature.properties?.osm_id || label}-${point.latitude}-${point.longitude}`,
              label,
              point,
            } : null;
          })
          .filter(Boolean);
        SEARCH_CACHE.set(query, nextSuggestions);
        if (SEARCH_CACHE.size > 100) SEARCH_CACHE.delete(SEARCH_CACHE.keys().next().value);
        setSuggestions(nextSuggestions);
      } catch (error) {
        if (!controller.signal.aborted) {
          setSearchError(error.message || 'Address suggestions could not be loaded.');
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, Math.max(waitForDebounce, waitForRateLimit));

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [chosenLabel, isOpen, query]);

  const chooseSuggestion = (suggestion) => {
    setChosenLabel(suggestion.label);
    setIsOpen(false);
    setSuggestions([]);
    setSearchError('');
    setActiveIndex(-1);
    onSelect(suggestion);
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Escape') {
      setIsOpen(false);
      return;
    }
    if (event.key === 'ArrowDown' && suggestions.length) {
      event.preventDefault();
      setIsOpen(true);
      setActiveIndex((index) => (index + 1) % suggestions.length);
    } else if (event.key === 'ArrowUp' && suggestions.length) {
      event.preventDefault();
      setActiveIndex((index) => (index <= 0 ? suggestions.length - 1 : index - 1));
    } else if (event.key === 'Enter' && isOpen) {
      event.preventDefault();
      if (activeIndex >= 0) chooseSuggestion(suggestions[activeIndex]);
    }
  };

  const message = searchError
    || (loading ? 'Searching Balagtas addresses…' : query.length < 3 ? '' : 'No address suggestions inside Balagtas. Try a street or landmark.');

  return (
    <div className="register-centers-field center-address-search">
      <span className="center-address-search__icon"><SearchIcon /></span>
      <input
        id={inputId}
        name="location"
        type="search"
        autoComplete="off"
        value={value}
        placeholder="Search a street, building, or landmark"
        onFocus={() => setIsOpen(true)}
        onChange={(event) => {
          setChosenLabel('');
          setActiveIndex(-1);
          setIsOpen(true);
          setSuggestions([]);
          setLoading(false);
          setSearchError('');
          onChange(event.target.value);
        }}
        onBlur={(event) => {
          if (!event.currentTarget.parentElement?.contains(event.relatedTarget)) setIsOpen(false);
        }}
        onKeyDown={handleKeyDown}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={shouldShowSuggestions}
        aria-controls={listId}
        aria-activedescendant={activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? 'center-location-error' : undefined}
      />
      {query && <button className="center-address-search__clear" type="button" onClick={() => { setChosenLabel(''); setIsOpen(false); setSuggestions([]); setLoading(false); setSearchError(''); onChange(''); }} aria-label="Clear address search">×</button>}
      {shouldShowSuggestions && (
        <div className="center-address-search__suggestions" id={listId} role="listbox" aria-label="Address suggestions in Balagtas">
          {suggestions.map((suggestion, index) => (
            <button
              id={`${listId}-${index}`}
              key={suggestion.id}
              type="button"
              role="option"
              aria-selected={index === activeIndex}
              className={index === activeIndex ? 'active' : ''}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => chooseSuggestion(suggestion)}
            >
              <span><SearchIcon /></span>
              <span>{suggestion.label}</span>
            </button>
          ))}
          {!suggestions.length && <p role="status">{message}</p>}
        </div>
      )}
      <span className="center-address-search__attribution">Address suggestions by Photon · OpenStreetMap contributors</span>
    </div>
  );
}
