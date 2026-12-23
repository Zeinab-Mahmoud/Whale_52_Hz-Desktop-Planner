import { useState, useRef, useEffect, useCallback } from 'react';
import { Search, X, SlidersHorizontal } from 'lucide-react';
import { PRIORITY_LABELS, STATUS_LABELS } from '../utils/labels';

const PRIORITY_OPTIONS = ['all', 'none', 'low', 'medium', 'high'];
const STATUS_OPTIONS = ['all', 'active', 'completed'];

function SearchFilter({
  searchQuery,
  onSearchChange,
  filters,
  onFilterChange,
  sections,
  tags = [],
  onClearAll,
}) {
  const [showFilters, setShowFilters] = useState(false);
  const popoverRef = useRef(null);
  const buttonRef = useRef(null);

  const selectedTags = Array.isArray(filters.tags) ? filters.tags : [];

  const activeFilterCount = [
    filters.status !== 'all',
    filters.priority !== 'all',
    filters.section !== 'all',
    filters.overdue !== 'all',
    selectedTags.length > 0,
  ].filter(Boolean).length;

  const hasActiveFilters = searchQuery || activeFilterCount > 0;

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(e.target) &&
        buttonRef.current &&
        !buttonRef.current.contains(e.target)
      ) {
        setShowFilters(false);
      }
    };
    if (showFilters) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showFilters]);

  const handleFilterChange = useCallback((key, value) => {
    onFilterChange({ ...filters, [key]: value });
  }, [filters, onFilterChange]);

  const toggleTagFilter = useCallback((tag) => {
    const current = Array.isArray(filters.tags) ? filters.tags : [];
    const key = tag.toLowerCase();
    const exists = current.some((t) => t.toLowerCase() === key);
    const next = exists
      ? current.filter((t) => t.toLowerCase() !== key)
      : [...current, tag];
    onFilterChange({ ...filters, tags: next });
  }, [filters, onFilterChange]);

  const handleClearAll = useCallback(() => {
    onSearchChange('');
    onFilterChange({
      status: 'all',
      priority: 'all',
      section: 'all',
      overdue: 'all',
      tags: [],
    });
    setShowFilters(false);
  }, [onSearchChange, onFilterChange]);

  return (
    <div className="search-filter">
      <div className="search-filter-bar">
        <div className="search-input-wrapper">
          <Search size={13} strokeWidth={1.5} className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="ابحث في المهام"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
          />
          {searchQuery && (
            <button
              className="search-clear-btn"
              onClick={() => onSearchChange('')}
              aria-label="امسح البحث"
            >
              <X size={12} strokeWidth={2} />
            </button>
          )}
        </div>
        <button
          ref={buttonRef}
          className={`filter-toggle-btn ${showFilters ? 'active' : ''} ${activeFilterCount > 0 ? 'has-filters' : ''}`}
          onClick={() => setShowFilters(!showFilters)}
          title="فلاتر"
          type="button"
        >
          <SlidersHorizontal size={13} strokeWidth={1.5} />
          {activeFilterCount > 0 && (
            <span className="filter-count">{activeFilterCount}</span>
          )}
        </button>
      </div>

      {showFilters && (
        <div className="filter-popover" ref={popoverRef}>
          <div className="filter-group">
            <span className="filter-label">الحالة</span>
            <div className="filter-options">
              {STATUS_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  className={`filter-option ${filters.status === opt ? 'active' : ''}`}
                  onClick={() => handleFilterChange('status', opt)}
                  type="button"
                >
                  {STATUS_LABELS[opt] || opt}
                </button>
              ))}
            </div>
          </div>

          <div className="filter-group">
            <span className="filter-label">الأولوية</span>
            <div className="filter-options">
              {PRIORITY_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  className={`filter-option ${filters.priority === opt ? 'active' : ''}`}
                  onClick={() => handleFilterChange('priority', opt)}
                  type="button"
                >
                  {opt === 'all' ? 'الكل' : PRIORITY_LABELS[opt] || opt}
                </button>
              ))}
            </div>
          </div>

          <div className="filter-group">
            <span className="filter-label">القسم</span>
            <div className="filter-options">
              <button
                className={`filter-option ${filters.section === 'all' ? 'active' : ''}`}
                onClick={() => handleFilterChange('section', 'all')}
                type="button"
              >
                الكل
              </button>
              {sections.map((s) => (
                <button
                  key={s.id}
                  className={`filter-option ${filters.section === s.id ? 'active' : ''}`}
                  onClick={() => handleFilterChange('section', s.id)}
                  type="button"
                >
                  {s.title}
                </button>
              ))}
            </div>
          </div>

          <div className="filter-group">
            <span className="filter-label">المتأخر</span>
            <div className="filter-options">
              <button
                className={`filter-option ${filters.overdue === 'all' ? 'active' : ''}`}
                onClick={() => handleFilterChange('overdue', 'all')}
                type="button"
              >
                الكل
              </button>
              <button
                className={`filter-option ${filters.overdue === 'overdue' ? 'active' : ''}`}
                onClick={() => handleFilterChange('overdue', 'overdue')}
                type="button"
              >
                متأخر
              </button>
            </div>
          </div>

          {(tags.length > 0 || selectedTags.length > 0) && (
            <div className="filter-group">
              <span className="filter-label">تاجات</span>
              <div className="filter-options">
                <button
                  className={`filter-option ${selectedTags.length === 0 ? 'active' : ''}`}
                  onClick={() => handleFilterChange('tags', [])}
                  type="button"
                >
                  الكل
                </button>
                {tags.map((tag) => {
                  const selected = selectedTags.some(
                    (t) => t.toLowerCase() === tag.toLowerCase()
                  );
                  return (
                    <button
                      key={tag}
                      className={`filter-option tag-option ${selected ? 'active' : ''}`}
                      onClick={() => toggleTagFilter(tag)}
                      type="button"
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {hasActiveFilters && (
            <button className="filter-clear-all" onClick={handleClearAll} type="button">
              امسح الفلاتر
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default SearchFilter;
