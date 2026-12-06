from __future__ import annotations

from datetime import datetime, timezone

DEMO_STATUS = "DEMO"
DEMO_SOURCE = "Fictional YatraMind demo fixture; not a verified merchant, menu, stock or price feed"
FIXTURE_UPDATED_AT = datetime(2026, 1, 1, 0, 0, 0, tzinfo=timezone.utc)
JAIPUR_DEMO_ANCHOR = (26.9124, 75.7873)
DEMO_WARNING = "These listings, prices and availability details are illustrative demonstration data. Actual prices and stock may differ."

FOOD_OUTLETS: tuple[dict[str, object], ...] = (
    {
        "id": "food-pink-city-street-kitchen", "name": "Pink City Street Kitchen", "business_type": "food",
        "category": "street_food", "price_level": "budget", "destination": "Jaipur",
        "area": "Near Bapu Bazaar", "latitude": "26.9166000", "longitude": "75.8238000",
        "address": "Illustrative area pin only, near Bapu Bazaar, Jaipur; not a verified street address.",
        "description": "A fictional street-food listing for the YatraMind Jaipur demonstration. Menu, area and prices are examples only.",
        "tags": ["rajasthani", "street-food", "budget", "vegetarian", "vegan-options"],
        "image_url": "/manus-storage/async-images/NZDrbt9HZP1wEjxYQBrSGu/image-1.webp",
        "menu_items": (
            {"id": "menu-pink-city-pyaaz-kachori", "name": "Pyaaz Kachori", "description": "Illustrative Rajasthani savoury pastry; verify ingredients and price in person.", "category": "Snacks", "dietary_type": "vegetarian", "price": "35", "availability": "available", "comparison_key": "kachori"},
            {"id": "menu-pink-city-samosa", "name": "Samosa", "description": "Illustrative savoury snack; verify ingredients and price in person.", "category": "Snacks", "dietary_type": "vegetarian", "price": "20", "availability": "available", "comparison_key": None},
            {"id": "menu-pink-city-poha", "name": "Poha", "description": "Illustrative flattened-rice breakfast; verify ingredients and price in person.", "category": "Breakfast", "dietary_type": "vegan", "price": "40", "availability": "available", "comparison_key": None},
            {"id": "menu-pink-city-masala-chai", "name": "Masala Chai", "description": "Illustrative spiced tea; milk and ingredients are not independently verified.", "category": "Beverages", "dietary_type": "vegetarian", "price": "15", "availability": "available", "comparison_key": None},
            {"id": "menu-pink-city-lassi", "name": "Lassi", "description": "Illustrative yogurt drink; verify ingredients and price in person.", "category": "Beverages", "dietary_type": "vegetarian", "price": "45", "availability": "available", "comparison_key": "lassi"},
            {"id": "menu-pink-city-dal-kachori", "name": "Dal Kachori", "description": "Illustrative lentil-filled pastry; verify ingredients and price in person.", "category": "Snacks", "dietary_type": "vegetarian", "price": "30", "availability": "available", "comparison_key": None},
            {"id": "menu-pink-city-dhokla", "name": "Dhokla", "description": "Illustrative sample item marked unavailable in this demo fixture.", "category": "Snacks", "dietary_type": "vegetarian", "price": "45", "availability": "unavailable", "comparison_key": None},
        ),
    },
    {
        "id": "food-royal-thali-house", "name": "Royal Thali House", "business_type": "food",
        "category": "restaurant", "price_level": "mid-range", "destination": "Jaipur",
        "area": "Near MI Road", "latitude": "26.9122000", "longitude": "75.8026000",
        "address": "Illustrative area pin only, near MI Road, Jaipur; not a verified street address.",
        "description": "A fictional traditional Indian restaurant listing created for the YatraMind Jaipur demonstration.",
        "tags": ["rajasthani", "traditional-indian", "mid-range", "vegetarian"],
        "image_url": "/manus-storage/async-images/NZDrbt9HZP1wEjxYQBrSGu/image-2.webp",
        "menu_items": (
            {"id": "menu-royal-rajasthani-thali", "name": "Rajasthani Thali", "description": "Illustrative regional platter; exact components are not independently verified.", "category": "Main course", "dietary_type": "vegetarian", "price": "220", "availability": "available", "comparison_key": None},
            {"id": "menu-royal-dal-baati", "name": "Dal Baati Churma", "description": "Illustrative regional meal; verify ingredients and price in person.", "category": "Main course", "dietary_type": "vegetarian", "price": "180", "availability": "available", "comparison_key": None},
            {"id": "menu-royal-paneer-curry", "name": "Paneer Curry", "description": "Illustrative curry; verify ingredients and price in person.", "category": "Main course", "dietary_type": "vegetarian", "price": "160", "availability": "available", "comparison_key": None},
            {"id": "menu-royal-roti", "name": "Roti", "description": "Illustrative bread; verify ingredients and price in person.", "category": "Main course", "dietary_type": "vegan", "price": "15", "availability": "available", "comparison_key": None},
            {"id": "menu-royal-jeera-rice", "name": "Jeera Rice", "description": "Illustrative rice dish; verify ingredients and price in person.", "category": "Main course", "dietary_type": "vegetarian", "price": "90", "availability": "available", "comparison_key": None},
            {"id": "menu-royal-buttermilk", "name": "Buttermilk", "description": "Illustrative dairy drink; verify ingredients and price in person.", "category": "Beverages", "dietary_type": "vegetarian", "price": "40", "availability": "available", "comparison_key": None},
        ),
    },
    {
        "id": "food-jaipur-cafe-corner", "name": "Jaipur Cafe Corner", "business_type": "food",
        "category": "cafe", "price_level": "premium", "destination": "Jaipur",
        "area": "Near C-Scheme", "latitude": "26.9124000", "longitude": "75.7928000",
        "address": "Illustrative area pin only, near C-Scheme, Jaipur; not a verified street address.",
        "description": "A fictional cafe listing for the YatraMind Jaipur demonstration. No real venue, hours or rating are represented.",
        "tags": ["cafe", "coffee", "premium", "vegetarian"],
        "image_url": "/manus-storage/async-images/NZDrbt9HZP1wEjxYQBrSGu/image-3.webp",
        "menu_items": (
            {"id": "menu-cafe-cold-coffee", "name": "Cold Coffee", "description": "Illustrative cafe beverage; verify ingredients and price in person.", "category": "Beverages", "dietary_type": "vegetarian", "price": "140", "availability": "available", "comparison_key": None},
            {"id": "menu-cafe-sandwich", "name": "Sandwich", "description": "Illustrative cafe sandwich; verify fillings and price in person.", "category": "Snacks", "dietary_type": "vegetarian", "price": "160", "availability": "available", "comparison_key": None},
            {"id": "menu-cafe-burger", "name": "Veg Burger", "description": "Illustrative vegetarian burger; verify ingredients and price in person.", "category": "Snacks", "dietary_type": "vegetarian", "price": "180", "availability": "available", "comparison_key": None},
            {"id": "menu-cafe-pasta", "name": "Pasta", "description": "Illustrative cafe meal; verify ingredients and price in person.", "category": "Main course", "dietary_type": "vegetarian", "price": "220", "availability": "available", "comparison_key": None},
            {"id": "menu-cafe-cappuccino", "name": "Cappuccino", "description": "Illustrative coffee; verify dairy ingredients and price in person.", "category": "Beverages", "dietary_type": "vegetarian", "price": "130", "availability": "available", "comparison_key": None},
            {"id": "menu-cafe-brownie", "name": "Brownie", "description": "Illustrative dessert; verify ingredients and price in person.", "category": "Desserts", "dietary_type": "vegetarian", "price": "110", "availability": "available", "comparison_key": None},
        ),
    },
    {
        "id": "food-hawa-mahal-food-point", "name": "Hawa Mahal Food Point", "business_type": "food",
        "category": "local_specialities", "price_level": "budget-to-mid-range", "destination": "Jaipur",
        "area": "Near Hawa Mahal", "latitude": "26.9238000", "longitude": "75.8267000",
        "address": "Illustrative area pin only, near Hawa Mahal, Jaipur; not a verified street address.",
        "description": "A fictional Jaipur snacks and local-food listing created solely for the YatraMind demonstration.",
        "tags": ["rajasthani", "local-speciality", "snacks", "budget", "vegetarian"],
        "image_url": "/manus-storage/async-images/NZDrbt9HZP1wEjxYQBrSGu/image-4.webp",
        "menu_items": (
            {"id": "menu-hawa-mirchi-vada", "name": "Mirchi Vada", "description": "Illustrative regional snack; verify spice, ingredients and price in person.", "category": "Snacks", "dietary_type": "vegetarian", "price": "30", "availability": "available", "comparison_key": None},
            {"id": "menu-hawa-kachori", "name": "Kachori", "description": "Illustrative savoury pastry; verify filling, ingredients and price in person.", "category": "Snacks", "dietary_type": "vegetarian", "price": "35", "availability": "available", "comparison_key": "kachori"},
            {"id": "menu-hawa-lassi", "name": "Lassi", "description": "Illustrative yogurt drink; verify ingredients and price in person.", "category": "Beverages", "dietary_type": "vegetarian", "price": "50", "availability": "available", "comparison_key": "lassi"},
            {"id": "menu-hawa-chaat", "name": "Chaat", "description": "Illustrative savoury snack; verify ingredients and price in person.", "category": "Snacks", "dietary_type": "vegetarian", "price": "60", "availability": "available", "comparison_key": None},
            {"id": "menu-hawa-chole-kulche", "name": "Chole Kulche", "description": "Illustrative regional street-food dish; verify ingredients and price in person.", "category": "Main course", "dietary_type": "vegetarian", "price": "90", "availability": "available", "comparison_key": None},
            {"id": "menu-hawa-jalebi", "name": "Jalebi", "description": "Illustrative sweet; verify ingredients and price in person.", "category": "Desserts", "dietary_type": "vegetarian", "price": "40", "availability": "available", "comparison_key": None},
        ),
    },
)

SHOPPING_SHOPS: tuple[dict[str, object], ...] = (
    {
        "id": "shop-pink-city-textile-house", "name": "Pink City Textile House", "business_type": "shopping",
        "category": "clothing_textiles", "price_level": "budget-to-mid-range", "destination": "Jaipur",
        "area": "Near Bapu Bazaar", "latitude": "26.9168000", "longitude": "75.8222000",
        "address": "Illustrative area pin only, near Bapu Bazaar, Jaipur; not a verified street address.",
        "description": "A fictional textile shop for the YatraMind Jaipur demonstration; no real merchant or catalogue is represented.",
        "tags": ["traditional-products", "clothing", "textiles", "souvenirs", "budget-friendly"],
        "image_url": "/manus-storage/async-images/NZDrbt9HZP1wEjxYQBrSGu/image-5.webp",
        "products": (
            {"id": "product-textile-cotton-kurta", "name": "Cotton Kurta", "description": "Illustrative cotton garment; size, fabric and price are not merchant-verified.", "category": "clothing", "price": "450", "availability": "available", "comparison_key": None},
            {"id": "product-textile-printed-dupatta", "name": "Printed Dupatta", "description": "Illustrative textile accessory; material and price are not merchant-verified.", "category": "textiles", "price": "250", "availability": "available", "comparison_key": None},
            {"id": "product-textile-jutti", "name": "Traditional Jutti", "description": "Illustrative footwear; sizes, material and price are not merchant-verified.", "category": "footwear", "price": "650", "availability": "available", "comparison_key": "traditional-jutti"},
            {"id": "product-textile-saree", "name": "Cotton Saree", "description": "Illustrative sample item marked unavailable in this demo fixture.", "category": "clothing", "price": "900", "availability": "unavailable", "comparison_key": None},
            {"id": "product-textile-tote", "name": "Fabric Tote Bag", "description": "Illustrative fabric accessory; material and price are not merchant-verified.", "category": "accessories", "price": "180", "availability": "available", "comparison_key": None},
            {"id": "product-textile-scarf", "name": "Cotton Scarf", "description": "Illustrative cotton scarf; material and price are not merchant-verified.", "category": "textiles", "price": "250", "availability": "available", "comparison_key": "cotton-scarf"},
        ),
    },
    {
        "id": "shop-royal-handicraft-studio", "name": "Royal Handicraft Studio", "business_type": "shopping",
        "category": "handicrafts", "price_level": "mid-range", "destination": "Jaipur",
        "area": "Near Johari Bazaar", "latitude": "26.9184000", "longitude": "75.8260000",
        "address": "Illustrative area pin only, near Johari Bazaar, Jaipur; not a verified street address.",
        "description": "A fictional crafts studio used only for the YatraMind sample catalogue.",
        "tags": ["handicrafts", "traditional-products", "home-decor", "gifts", "souvenirs"],
        "image_url": "/manus-storage/async-images/cVLrNadCUXPEZkUvpDmsjh/image-1.webp",
        "products": (
            {"id": "product-craft-blue-pottery", "name": "Blue Pottery Vase", "description": "Illustrative ceramic home decor; product origin and price are not merchant-verified.", "category": "home-decor", "price": "750", "availability": "available", "comparison_key": None},
            {"id": "product-craft-wood-elephant", "name": "Wooden Elephant", "description": "Illustrative carved decor; material and price are not merchant-verified.", "category": "home-decor", "price": "350", "availability": "available", "comparison_key": None},
            {"id": "product-craft-wall-art", "name": "Decorative Wall Art", "description": "Illustrative wall decor; materials and price are not merchant-verified.", "category": "home-decor", "price": "500", "availability": "available", "comparison_key": None},
            {"id": "product-craft-jewellery", "name": "Handmade Jewellery", "description": "Illustrative sample item marked unavailable in this demo fixture.", "category": "jewellery", "price": "280", "availability": "unavailable", "comparison_key": None},
            {"id": "product-craft-miniature-painting", "name": "Miniature Painting", "description": "Illustrative art item; size, provenance and price are not merchant-verified.", "category": "art", "price": "1200", "availability": "available", "comparison_key": None},
        ),
    },
    {
        "id": "shop-budget-bazaar-finds", "name": "Budget Bazaar Finds", "business_type": "shopping",
        "category": "budget_market", "price_level": "budget", "destination": "Jaipur",
        "area": "Near Tripolia Bazaar", "latitude": "26.9192000", "longitude": "75.8190000",
        "address": "Illustrative area pin only, near Tripolia Bazaar, Jaipur; not a verified street address.",
        "description": "A fictional budget-market listing created solely to demonstrate product discovery and comparison.",
        "tags": ["budget-friendly", "local-market", "clothing", "souvenirs", "accessories"],
        "image_url": "/manus-storage/async-images/cVLrNadCUXPEZkUvpDmsjh/image-2.webp",
        "products": (
            {"id": "product-budget-scarf", "name": "Cotton Scarf", "description": "Illustrative cotton scarf; material and price are not merchant-verified.", "category": "textiles", "price": "150", "availability": "available", "comparison_key": "cotton-scarf"},
            {"id": "product-budget-handbag", "name": "Small Handbag", "description": "Illustrative accessory; dimensions, material and price are not merchant-verified.", "category": "accessories", "price": "300", "availability": "available", "comparison_key": None},
            {"id": "product-budget-bangles", "name": "Traditional Bangles", "description": "Illustrative accessory; materials and price are not merchant-verified.", "category": "jewellery", "price": "100", "availability": "available", "comparison_key": None},
            {"id": "product-budget-kurti", "name": "Printed Kurti", "description": "Illustrative garment; sizes, material and price are not merchant-verified.", "category": "clothing", "price": "400", "availability": "available", "comparison_key": None},
            {"id": "product-budget-keychain", "name": "Decorative Keychain", "description": "Illustrative sample item marked unavailable in this demo fixture.", "category": "souvenirs", "price": "60", "availability": "unavailable", "comparison_key": None},
        ),
    },
    {
        "id": "shop-jaipur-premium-collections", "name": "Jaipur Premium Collections", "business_type": "shopping",
        "category": "premium_clothing_gifts", "price_level": "premium", "destination": "Jaipur",
        "area": "Near MI Road", "latitude": "26.9126000", "longitude": "75.8029000",
        "address": "Illustrative area pin only, near MI Road, Jaipur; not a verified street address.",
        "description": "A fictional boutique listing for the YatraMind demonstration; inventory and merchant details are not real.",
        "tags": ["premium", "clothing", "gifts", "textiles", "accessories"],
        "image_url": "/manus-storage/async-images/cVLrNadCUXPEZkUvpDmsjh/image-3.webp",
        "products": (
            {"id": "product-premium-designer-kurta", "name": "Designer Kurta", "description": "Illustrative garment; designer, sizing and price are not merchant-verified.", "category": "clothing", "price": "1200", "availability": "available", "comparison_key": None},
            {"id": "product-premium-silk-dupatta", "name": "Silk Dupatta", "description": "Illustrative textile; fibre content and price are not merchant-verified.", "category": "textiles", "price": "1500", "availability": "available", "comparison_key": None},
            {"id": "product-premium-handbag", "name": "Premium Handbag", "description": "Illustrative accessory; material and price are not merchant-verified.", "category": "accessories", "price": "2200", "availability": "available", "comparison_key": None},
            {"id": "product-premium-gift-box", "name": "Decorative Gift Box", "description": "Illustrative gift item; material and price are not merchant-verified.", "category": "gifts", "price": "850", "availability": "available", "comparison_key": None},
            {"id": "product-premium-jutti", "name": "Traditional Jutti", "description": "Illustrative sample item marked unavailable in this demo fixture.", "category": "footwear", "price": "950", "availability": "unavailable", "comparison_key": "traditional-jutti"},
            {"id": "product-premium-scarf", "name": "Cotton Scarf", "description": "Illustrative cotton scarf; material and price are not merchant-verified.", "category": "textiles", "price": "400", "availability": "available", "comparison_key": "cotton-scarf"},
        ),
    },
)

ALL_BUSINESSES = FOOD_OUTLETS + SHOPPING_SHOPS
