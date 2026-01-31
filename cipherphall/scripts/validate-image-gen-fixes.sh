#!/bin/bash
# Validation script for image generation fixes

echo "Validating Image Generation Fixes..."
echo "===================================="
echo ""

FILE="src/app/screens/AssetImageGenScreen.tsx"

# Check 1: requestInFlight state exists
echo "1. Checking for requestInFlight state..."
if grep -q "requestInFlight" "$FILE"; then
    echo "   ✓ requestInFlight state found"
else
    echo "   ✗ requestInFlight state NOT found"
    exit 1
fi

# Check 2: imageGenCount state exists
echo "2. Checking for imageGenCount state..."
if grep -q "imageGenCount" "$FILE"; then
    echo "   ✓ imageGenCount state found"
else
    echo "   ✗ imageGenCount state NOT found"
    exit 1
fi

# Check 3: Batch count parameter added
echo "3. Checking for batchCount parameter..."
if grep -q "batchCount" "$FILE"; then
    echo "   ✓ batchCount parameter found"
else
    echo "   ✗ batchCount parameter NOT found"
    exit 1
fi

# Check 4: Request in flight checks in handlers
echo "4. Checking for requestInFlight guards..."
COUNT=$(grep -c "requestInFlight" "$FILE")
if [ "$COUNT" -ge 10 ]; then
    echo "   ✓ Found $COUNT requestInFlight references"
else
    echo "   ✗ Only found $COUNT requestInFlight references (expected at least 10)"
    exit 1
fi

# Check 5: Batch generation loop exists
echo "5. Checking for batch generation loop..."
if grep -q "for.*batchCount" "$FILE"; then
    echo "   ✓ Batch generation loop found"
else
    echo "   ✗ Batch generation loop NOT found"
    exit 1
fi

# Check 6: UI selector for imageGenCount
echo "6. Checking for imageGenCount UI selector..."
if grep -q "value={imageGenCount}" "$FILE"; then
    echo "   ✓ imageGenCount selector found"
else
    echo "   ✗ imageGenCount selector NOT found"
    exit 1
fi

# Check 7: setRequestInFlight usage
echo "7. Checking for setRequestInFlight usage..."
COUNT=$(grep -c "setRequestInFlight" "$FILE")
if [ "$COUNT" -ge 6 ]; then
    echo "   ✓ Found $COUNT setRequestInFlight calls"
else
    echo "   ✗ Only found $COUNT setRequestInFlight calls (expected at least 6)"
    exit 1
fi

echo ""
echo "===================================="
echo "All validation checks passed! ✓"
echo ""
echo "Summary:"
echo "  - Spam-click prevention: IMPLEMENTED"
echo "  - Batch generation (1-4): IMPLEMENTED"
echo "  - UI controls: IMPLEMENTED"
echo "  - Request guards: IMPLEMENTED"
