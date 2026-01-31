# Compare Lab Code Changes - Key Differences

## 1. Type Definitions

### Before
```typescript
type CompareSlot = {
  backend: ImageGenBackend;
  imageBase64: string | null;
  imagePath: string | null;
  isLoading: boolean;
  error: string | null;
  generationTime: number | null;
};
```

### After
```typescript
type CompareSlot = {
  backend: ImageGenBackend;
  imageBase64: string | null;
  imagePath: string | null;
  isLoading: boolean;
  error: string | null;
  generationTime: number | null;
  rating: "thumbs_up" | "thumbs_down" | null;  // NEW
  ratingReason: string | null;                   // NEW
};

type RatingReason = {                            // NEW
  value: string;
  label: string;
};
```

## 2. State Management

### Before
```typescript
const [prompt, setPrompt] = useState("");
const [selectedBackends, setSelectedBackends] = useState<ImageGenBackend[]>(["openai", "gemini"]);
const [slots, setSlots] = useState<CompareSlot[]>([]);
const [isGenerating, setIsGenerating] = useState(false);
```

### After
```typescript
const [prompt, setPrompt] = useState("");
const [selectedBackends, setSelectedBackends] = useState<ImageGenBackend[]>(["openai", "gemini"]);
const [slots, setSlots] = useState<CompareSlot[]>([]);
const [isGenerating, setIsGenerating] = useState(false);
const [selectedImageModal, setSelectedImageModal] = useState<{  // NEW
  imageBase64: string;
  backend: ImageGenBackend;
  index: number;
} | null>(null);
const [ratingModalIndex, setRatingModalIndex] = useState<number | null>(null);     // NEW
const [tempRating, setTempRating] = useState<"thumbs_up" | "thumbs_down" | null>(null);  // NEW
const [tempRatingReason, setTempRatingReason] = useState<string | null>(null);     // NEW
```

## 3. Image Container

### Before
```tsx
<div
  style={{
    aspectRatio: "1",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "16px",
    background: "var(--color-background)",
  }}
>
  {/* image rendering */}
</div>
```

### After
```tsx
<div
  onClick={() => handleImageClick(slot, index)}  // NEW: Click handler
  style={{
    aspectRatio: "1",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "16px",
    background: "var(--color-background)",
    cursor: slot.imageBase64 && !slot.isLoading && !slot.error ? "pointer" : "default",  // NEW
    transition: "transform 0.15s ease",  // NEW
  }}
  onMouseEnter={(e) => {  // NEW: Hover effect
    if (slot.imageBase64 && !slot.isLoading && !slot.error) {
      e.currentTarget.style.transform = "scale(1.02)";
    }
  }}
  onMouseLeave={(e) => {  // NEW: Reset hover
    e.currentTarget.style.transform = "scale(1)";
  }}
>
  {/* image rendering */}
</div>
```

## 4. Rating UI (Completely New)

### Before
No rating UI existed.

### After
```tsx
{/* Rating & Actions */}
{slot.imageBase64 && !slot.isLoading && !slot.error && (
  <div style={{ padding: "12px 16px", borderTop: "1px solid var(--color-border)", display: "flex", flexDirection: "column", gap: "8px" }}>
    {/* Rating Buttons */}
    <div style={{ display: "flex", gap: "8px" }}>
      <button onClick={() => handleRatingClick(index, "thumbs_up")} /* styling */>
        👍
      </button>
      <button onClick={() => handleRatingClick(index, "thumbs_down")} /* styling */>
        👎
      </button>
    </div>

    {/* Rating Reason Display */}
    {slot.ratingReason && (
      <div /* styling */>
        {THUMBS_UP_REASONS.concat(THUMBS_DOWN_REASONS).find(r => r.value === slot.ratingReason)?.label}
      </div>
    )}

    {/* Select Winner Button */}
    <button onClick={() => handleSelectWinner(index)} /* styling */>
      {slot.rating === "thumbs_up" ? "✓ Winner" : "Select Winner"}
    </button>
  </div>
)}
```

## 5. New Handler Functions

### handleImageClick
```typescript
const handleImageClick = (slot: CompareSlot, index: number) => {
  if (slot.imageBase64 && !slot.isLoading && !slot.error) {
    setSelectedImageModal({
      imageBase64: slot.imageBase64,
      backend: slot.backend,
      index,
    });
  }
};
```

### handleRatingClick
```typescript
const handleRatingClick = (index: number, rating: "thumbs_up" | "thumbs_down") => {
  setRatingModalIndex(index);
  setTempRating(rating);
  setTempRatingReason(null);
};
```

### handleSaveRating
```typescript
const handleSaveRating = () => {
  if (ratingModalIndex !== null && tempRating) {
    setSlots((prev) =>
      prev.map((slot, i) =>
        i === ratingModalIndex
          ? { ...slot, rating: tempRating, ratingReason: tempRatingReason }
          : slot
      )
    );
    setRatingModalIndex(null);
    setTempRating(null);
    setTempRatingReason(null);
  }
};
```

### handleSelectWinner
```typescript
const handleSelectWinner = (index: number) => {
  setSlots((prev) =>
    prev.map((slot, i) => ({
      ...slot,
      rating: i === index ? "thumbs_up" : slot.rating,
    }))
  );
};
```

## 6. New Modals

Two new modal components were added:
1. **Full-Size Image Modal** - Dark overlay with large image view
2. **Rating Reason Modal** - Dialog for selecting rating reason

See the full implementation in the updated file.

## Summary of Changes

- **Lines added**: ~250
- **Lines modified**: ~20
- **New handler functions**: 5
- **New state variables**: 4
- **New modal components**: 2
- **Breaking changes**: None (backward compatible)
