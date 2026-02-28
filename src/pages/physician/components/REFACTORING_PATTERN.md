// REFACTORED SECTION COMPONENT PATTERN
// Apply this pattern to all remaining section components

interface SectionData {
  // Define all your fields here
}

interface SectionProps {
  data: SectionData | null;
  errors?: Record<string, string>;  // NEW: errors passed from parent
  onUpdate: (data: SectionData) => void;  // CHANGED: removed isComplete parameter - parent calculates it
}

const EMPTY_DATA: SectionData = {
  // Initialize empty state
};

const SectionComponent: React.FC<SectionProps> = ({
  data,
  errors = {},
  onUpdate,
}) => {
  // 1. Memoize the form data from props
  const formData = useMemo(() => {
    return data ? { ...EMPTY_DATA, ...data } : { ...EMPTY_DATA };
  }, [data]);

  // 2. Simple onChange handler that calls onUpdate
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    const newData = { ...formData, [name]: value } as SectionData;
    onUpdate(newData);
  };

  return (
    <div>
      {/* Render fields */}
      <input
        name="fieldName"
        value={formData.fieldName}
        onChange={handleChange}
      />
      {/* Display errors from parent */}
      {errors.fieldName && (
        <p className="text-xs text-red-600 mt-1">{errors.fieldName}</p>
      )}
    </div>
  );
};

export default SectionComponent;

/**
 * KEY CHANGES FROM OLD PATTERN:
 * 
 * 1. REMOVED: useState for formData - now using memoized prop
 * 2. REMOVED: useState for errors - now using prop from parent
 * 3. REMOVED: useState for completion status - parent calculates this
 * 4. REMOVED: useEffect for auto-save/debounce - now immediate onUpdate
 * 5. REMOVED: All validation logic - moved to parent/API layer
 * 6. REMOVED: Complex hydration logic - parent manages data flow
 * 
 * 2. SIMPLIFIED: onUpdate signature - just pass data, not completion status
 * 3. ADDED: errors prop to display validation errors
 * 
 * BENEFITS:
 * - Single source of truth (Zustand store)
 * - Easier to debug - all state is central
 * - Simpler components - just render and call onUpdate
 * - All error handling in one place (API service)
 * - No prop drilling complex logic
 */
