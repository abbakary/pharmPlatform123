"use client";

import { useState, useMemo, useEffect } from "react";
import {
  Package as PackageIcon,
  Search,
  Plus,
  Trash2,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  Beaker,
  Shield,
  Layers,
  ArrowRight,
  Edit3,
  Calendar,
  Tag,
  Box,
  AlertTriangle,
  CheckCircle2,
  Filter,
  BarChart3,
  Sparkles,
  Info,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { usePlatformAuth } from "@/lib/platform-auth-context";
import { fetchInventory, createProduct, updateProduct, deleteProduct, fetchCategories, fetchSubCategories, uploadProductImage } from "@/lib/inventory-api";
import { toast } from "sonner";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import {
  INVENTORY_DATA,
  type InventoryCategory,
  type InventorySubCategory,
  type InventoryProductTemplate
} from "@/lib/inventory-data";
import { formatStockBreakdown } from "@/lib/packaging";

interface Batch {
  id: string;
  batchNo: string;
  expiryDate: string;
  quantity: number;
  buyPrice: number;
  sellPrice: number;
}

interface InventoryItem {
  id: string;
  name: string;
  genericName?: string;
  category: string;
  subcategory: string;
  baseUnit: string;
  requiresPrescription: boolean;
  packagingLevels: any[];
  stock: number;
  price: number;
  batches: Batch[];
  image?: string;
}

export default function InventoryWizardPage() {
  // Wizard State
  const [step, setStep] = useState(1);
  const [selectedCategory, setSelectedCategory] = useState<InventoryCategory | null>(null);
  const [selectedSubCategory, setSelectedSubCategory] = useState<InventorySubCategory | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<InventoryProductTemplate | null>(null);
  const [isCustomProduct, setIsCustomProduct] = useState(false);

  // Product Form State (Step 3)
  const [productForm, setProductForm] = useState({
    name: "",
    genericName: "",
    baseUnit: "tablet",
    requiresPrescription: false,
    packagingLevels: [] as any[]
  });
  const [productImageFile, setProductImageFile] = useState<File | null>(null);
  const [productImagePreview, setProductImagePreview] = useState("");

  // Batch State (Step 4)
  const [batches, setBatches] = useState<Batch[]>([
    { id: "1", batchNo: "", expiryDate: "", quantity: 0, buyPrice: 0, sellPrice: 0 }
  ]);

  // Dashboard Data
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // Dashboard UI State
  const [dashCategoryFilter, setDashCategoryFilter] = useState<string>("all");
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());
  const [editingItem, setEditingItem] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<{ stock: number; price: number; image: string }>({ stock: 0, price: 0, image: "" });
  const [editImageFile, setEditImageFile] = useState<File | null>(null);
  const [editImagePreview, setEditImagePreview] = useState("");

  // --- Logic ---

  const handleReset = () => {
    setStep(1);
    setSelectedCategory(null);
    setSelectedSubCategory(null);
    setSelectedProduct(null);
    setIsCustomProduct(false);
    setProductForm({
      name: "",
      genericName: "",
      baseUnit: "tablet",
      requiresPrescription: false,
      packagingLevels: []
    });
    setProductImageFile(null);
    setProductImagePreview("");
    setBatches([{ id: "1", batchNo: "", expiryDate: "", quantity: 0, buyPrice: 0, sellPrice: 0 }]);
  };

  const handleSelectProduct = (p: InventoryProductTemplate) => {
    setSelectedProduct(p);
    setIsCustomProduct(false);
    setProductForm({
      name: p.name,
      genericName: p.genericName || "",
      baseUnit: p.baseUnit,
      requiresPrescription: p.requiresPrescription,
      packagingLevels: p.packagingOptions
    });
    setProductImageFile(null);
    setProductImagePreview("");
    setStep(4);
  };

  const handleCustomProduct = () => {
    setIsCustomProduct(true);
    setSelectedProduct(null);
    setProductForm({
      name: "",
      genericName: "",
      baseUnit: "tablet",
      requiresPrescription: false,
      packagingLevels: []
    });
    setProductImageFile(null);
    setProductImagePreview("");
    setStep(3);
  };

  const handleAddBatchLine = () => {
    setBatches([...batches, { id: Date.now().toString(), batchNo: "", expiryDate: "", quantity: 0, buyPrice: 0, sellPrice: 0 }]);
  };

  const handleRemoveBatchLine = (id: string) => {
    setBatches(batches.filter(b => b.id !== id));
  };

  const updateBatch = (id: string, field: keyof Batch, value: any) => {
    setBatches(batches.map(b => b.id === id ? { ...b, [field]: value } : b));
  };

  const handleSaveProduct = async () => {
    if (!productForm.name) {
      toast.error("Product name is required");
      return;
    }

    try {
      const totalStock = batches.reduce((sum, b) => sum + Number(b.quantity), 0);
      const avgPrice = batches.length > 0 ? batches[0].sellPrice : 0;
      const imageUrl = productImageFile
        ? await uploadProductImage(productImageFile)
        : productImagePreview;

      const productData = {
        name: productForm.name,
        generic_name: productForm.genericName,
        category: selectedCategory?.name || "Other",
        subcategory: selectedSubCategory?.name || "Other",
        base_unit: productForm.baseUnit,
        requires_prescription: productForm.requiresPrescription,
        packaging_levels: productForm.packagingLevels,
        stock: totalStock,
        price: avgPrice,
        image: imageUrl,
        batches: batches.filter(b => b.batchNo && b.quantity > 0)
      };

      // Save to backend API
      const savedProduct = await createProduct(productData);
      
      // Convert to local format
      const newItem: InventoryItem = {
        id: savedProduct.id || Math.random().toString(36).substr(2, 9).toUpperCase(),
        name: savedProduct.name || productForm.name,
        genericName: savedProduct.generic_name || productForm.genericName,
        category: savedProduct.category || selectedCategory?.name || "Other",
        subcategory: savedProduct.subcategory || selectedSubCategory?.name || "Other",
        baseUnit: savedProduct.base_unit || productForm.baseUnit,
        requiresPrescription: savedProduct.requires_prescription || productForm.requiresPrescription,
        packagingLevels: savedProduct.packaging_levels || productForm.packagingLevels,
        stock: savedProduct.stock || totalStock,
        price: savedProduct.price || avgPrice,
        batches: savedProduct.batches || batches.filter(b => b.batchNo && b.quantity > 0),
        image: savedProduct.image || imageUrl || ""
      };

      setInventory([newItem, ...inventory]);
      toast.success(`${productForm.name} saved to inventory!`);
      
      // Emit inventory update event for other components
      window.dispatchEvent(new CustomEvent('inventoryUpdate', {
        detail: {
          product: newItem,
          message: `${productForm.name} has been added to inventory!`,
          action: 'create'
        }
      }));
      
      handleReset();
    } catch (error) {
      console.error('Failed to save product:', error);
      toast.error('Failed to save product. Please try again.');
    }
  };

  const toggleExpand = (id: string) => {
    setExpandedItems(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleDeleteItem = async (id: string) => {
    const itemToDelete = inventory.find(item => item.id === id);
    
    try {
      // Delete from backend API
      await deleteProduct(id);
      
      // Update local state
      setInventory(prev => prev.filter(item => item.id !== id));
      toast.success("Product removed from inventory");
      
      // Emit inventory update event for deletion
      if (itemToDelete) {
        window.dispatchEvent(new CustomEvent('inventoryUpdate', {
          detail: {
            productId: id,
            message: `${itemToDelete.name} has been removed from inventory!`,
            action: 'delete'
          }
        }));
      }
    } catch (error) {
      console.error('Failed to delete product:', error);
      toast.error('Failed to delete product. Please try again.');
    }
  };

  const handleStartEdit = (item: InventoryItem) => {
    setEditingItem(item.id);
    setEditForm({ stock: item.stock, price: item.price, image: item.image || "" });
    setEditImageFile(null);
    setEditImagePreview(item.image || "");
  };

  const handleSaveEdit = async (id: string) => {
    try {
      const imageUrl = editImageFile
        ? await uploadProductImage(editImageFile)
        : editForm.image;

      // Update backend API
      const updatedProduct = await updateProduct(id, {
        stock: Number(editForm.stock),
        price: Number(editForm.price),
        image: imageUrl
      });

      // Update local state
      setInventory(prev => prev.map(item =>
        item.id === id ? { ...item, stock: Number(editForm.stock), price: Number(editForm.price), image: updatedProduct.image || imageUrl || item.image || "" } : item
      ));
      setEditingItem(null);
      toast.success("Product updated");
      
      // Emit inventory update event
      const updatedItem = inventory.find(item => item.id === id);
      if (updatedItem) {
        window.dispatchEvent(new CustomEvent('inventoryUpdate', {
          detail: {
            product: { ...updatedItem, stock: Number(editForm.stock), price: Number(editForm.price), image: updatedProduct.image || imageUrl || updatedItem.image || "" },
            message: `Product ${updatedItem.name} has been updated!`,
            action: 'update'
          }
        }));
      }
    } catch (error) {
      console.error('Failed to update product:', error);
      toast.error('Failed to update product. Please try again.');
    }
  };

  const handleAddNewBatch = (productId: string) => {
    const newBatch: Batch = {
      id: Date.now().toString(),
      batchNo: `BN${Date.now().toString().slice(-6)}`,
      expiryDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      quantity: 0,
      buyPrice: 0,
      sellPrice: 0
    };

    setInventory(prev => prev.map(item => {
      if (item.id === productId) {
        const updatedBatches = [...item.batches, newBatch];
        const totalStock = updatedBatches.reduce((sum, b) => sum + b.quantity, 0);
        const updatedItem = { ...item, batches: updatedBatches, stock: totalStock };
        
        // Emit inventory update event
        window.dispatchEvent(new CustomEvent('inventoryUpdate', {
          detail: {
            product: updatedItem,
            message: `New batch added to ${item.name}!`,
            action: 'batch_add'
          }
        }));
        
        return updatedItem;
      }
      return item;
    }));
    
    toast.success("New batch added - please update the details");
    // Expand the item to show the new batch
    setExpandedItems(prev => new Set(prev).add(productId));
  };

  useEffect(() => {
    // Load inventory from backend API on component mount
    const loadInventory = async () => {
      try {
        setIsLoading(true);
        const inventoryData = await fetchInventory();
        
        // Convert API data to local format
        const formattedInventory = inventoryData.map(item => ({
          id: item.id,
          name: item.name,
          genericName: item.generic_name || "",
          category: item.category || "Other",
          subcategory: item.subcategory || "Other",
          baseUnit: item.base_unit || "tablet",
          requiresPrescription: item.requires_prescription || false,
          packagingLevels: item.packaging_levels || [],
          stock: item.stock || 0,
          price: item.price || 0,
          batches: item.batches || [],
          image: item.image || ""
        }));
        
        setInventory(formattedInventory);
      } catch (error) {
        console.error('Failed to load inventory:', error);
        toast.error('Failed to load inventory data');
      } finally {
        setIsLoading(false);
      }
    };

    loadInventory();
  }, []);

  useEffect(() => {
    const handleInventoryUpdate = (event: CustomEvent) => {
      if (event.detail?.product) {
        setInventory(prev => {
          const existingIndex = prev.findIndex(p => p.id === event.detail.product.id);
          if (existingIndex >= 0) {
            // Update existing product
            const updated = [...prev];
            updated[existingIndex] = event.detail.product;
            return updated;
          } else {
            // Add new product
            return [event.detail.product, ...prev];
          }
        });
        
        // Show success notification
        if (event.detail?.message) {
          toast.success(event.detail.message);
        }
      }
    };

    // Add event listener for inventory updates
    window.addEventListener('inventoryUpdate', handleInventoryUpdate as EventListener);

    // Cleanup event listener on unmount
    return () => {
      window.removeEventListener('inventoryUpdate', handleInventoryUpdate as EventListener);
    };
  }, []);

  // --- Dashboard Filtering ---
  const allCategories = useMemo(() => {
    const cats = new Set(inventory.map(i => i.category));
    return Array.from(cats);
  }, [inventory]);

  const filteredDashboard = useMemo(() => {
    return inventory.filter(item => {
      const matchSearch = !searchTerm ||
        item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.genericName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.subcategory.toLowerCase().includes(searchTerm.toLowerCase());
      const matchCategory = dashCategoryFilter === "all" || item.category === dashCategoryFilter;
      return matchSearch && matchCategory;
    });
  }, [inventory, searchTerm, dashCategoryFilter]);

  // Group by category → subcategory
  const groupedDashboard = useMemo(() => {
    const groups: Record<string, Record<string, InventoryItem[]>> = {};
    filteredDashboard.forEach(item => {
      if (!groups[item.category]) groups[item.category] = {};
      if (!groups[item.category][item.subcategory]) groups[item.category][item.subcategory] = [];
      groups[item.category][item.subcategory].push(item);
    });
    return groups;
  }, [filteredDashboard]);

  // Stats
  const totalItems = inventory.length;
  const totalStock = inventory.reduce((s, i) => s + i.stock, 0);
  const lowStockCount = inventory.filter(i => i.stock > 0 && i.stock <= 10).length;
  const outOfStockCount = inventory.filter(i => i.stock === 0).length;

  const getCategoryIcon = (catName: string) => {
    const cat = INVENTORY_DATA.find(c => c.name === catName);
    return cat?.icon || "📦";
  };

  const isExpiringSoon = (dateStr: string) => {
    if (!dateStr) return false;
    const d = new Date(dateStr);
    const now = new Date();
    const diffMs = d.getTime() - now.getTime();
    const diffDays = diffMs / (1000 * 60 * 60 * 24);
    return diffDays <= 90 && diffDays > 0;
  };

  const isExpired = (dateStr: string) => {
    if (!dateStr) return false;
    return new Date(dateStr) < new Date();
  };

  // --- Render Steps ---

  const renderStep1 = () => (
    <div className="grid grid-cols-2 gap-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {INVENTORY_DATA.map(cat => (
        <button
          key={cat.id}
          onClick={() => { setSelectedCategory(cat); setStep(2); }}
          className="flex flex-col items-center gap-3 p-6 rounded-2xl border-2 border-slate-100 bg-white hover:border-emerald-500 hover:bg-emerald-50 transition-all group shadow-sm hover:shadow-md"
        >
          <span className="text-4xl group-hover:scale-110 transition-transform">{cat.icon}</span>
          <span className="font-bold text-slate-700 group-hover:text-emerald-700">{cat.name}</span>
        </button>
      ))}
    </div>
  );

  const renderStep2 = () => (
    <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-500">
      <Button variant="ghost" size="sm" onClick={() => setStep(1)} className="flex items-center gap-1 text-slate-500 hover:text-emerald-600">
        <ChevronLeft className="h-4 w-4" /> Back to Categories
      </Button>
      <div className="grid grid-cols-2 gap-3">
        {selectedCategory?.subcategories.map(sub => (
          <button
            key={sub.id}
            onClick={() => { setSelectedSubCategory(sub); setStep(3); }}
            className="flex items-center gap-3 p-4 rounded-xl border border-slate-200 bg-white hover:border-blue-500 hover:bg-blue-50 transition-all group"
          >
            <span className="text-2xl">{sub.icon}</span>
            <span className="font-medium text-slate-700 group-hover:text-blue-700">{sub.name}</span>
          </button>
        ))}
      </div>
    </div>
  );

  const renderStep3 = () => (
    <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-500">
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={() => setStep(2)} className="flex items-center gap-1 text-slate-500 hover:text-emerald-600">
          <ChevronLeft className="h-4 w-4" /> Back to Subcategories
        </Button>
        {!isCustomProduct && (
          <Button variant="outline" size="sm" onClick={handleCustomProduct} className="text-blue-600 border-blue-200 bg-blue-50">
            <Plus className="h-4 w-4 mr-1" /> Not in list? Add Custom
          </Button>
        )}
      </div>

      {!isCustomProduct ? (
        <div className="grid grid-cols-1 gap-2">
          {selectedSubCategory?.products.map(p => {
            const isRxProduct = p.requiresPrescription;
            const currentRxState = selectedProduct?.id === p.id ? productForm.requiresPrescription : isRxProduct;
            const isModifiedRx = selectedProduct?.id === p.id && productForm.requiresPrescription !== isRxProduct;
            
            return (
              <button
                key={p.id}
                onClick={() => handleSelectProduct(p)}
                className="flex items-center justify-between p-4 rounded-xl border border-slate-200 bg-white hover:border-emerald-500 hover:bg-emerald-50 transition-all group text-left"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <p className="font-bold text-slate-800">{p.name}</p>
                    {currentRxState && (
                      <Badge className="bg-purple-50 text-purple-700 border-purple-200 text-[9px] px-2 h-4 font-bold">
                        <Tag className="h-2.5 w-2.5 mr-1" /> Rx
                      </Badge>
                    )}
                    {isModifiedRx && (
                      <Badge className="bg-amber-50 text-amber-700 border-amber-200 text-[9px] px-2 h-4 font-bold">
                        Modified
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-slate-500">{p.genericName} • {p.baseUnit}</p>
                </div>
                <div className="flex items-center gap-2">
                  {/* Rx Override Toggle */}
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-400">Rx:</span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        const newRxState = !currentRxState;
                        const updatedProduct = { ...p, requiresPrescription: newRxState };
                        setSelectedProduct(updatedProduct);
                        setProductForm({
                          ...productForm,
                          name: updatedProduct.name,
                          genericName: updatedProduct.genericName,
                          baseUnit: updatedProduct.baseUnit,
                          requiresPrescription: newRxState,
                          packagingLevels: updatedProduct.packagingOptions
                        });
                      }}
                      className={cn(
                        "relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none",
                        currentRxState ? "bg-purple-500" : "bg-slate-300"
                      )}
                    >
                      <span className={cn(
                        "pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out",
                        currentRxState ? "translate-x-4" : "translate-x-0"
                      )} />
                    </button>
                  </div>
                  <ArrowRight className="h-4 w-4 text-slate-300 group-hover:text-emerald-500 transform group-hover:translate-x-1 transition-all" />
                </div>
              </button>
            );
          })}
          {selectedSubCategory?.products.length === 0 && (
            <div className="text-center py-8 text-slate-400">
              No predefined products in this section.
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4 bg-white p-6 rounded-2xl border border-slate-100 shadow-inner animate-in zoom-in-95 duration-300">
          <div className="space-y-2">
            <Label>Product Name</Label>
            <Input 
              placeholder="e.g. Paracetamol 500mg" 
              value={productForm.name}
              onChange={e => setProductForm({...productForm, name: e.target.value})}
              className="border-slate-200 focus:ring-emerald-500"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Generic Name</Label>
              <Input
                placeholder="e.g. Paracetamol"
                value={productForm.genericName}
                onChange={e => setProductForm({...productForm, genericName: e.target.value})}
              />
            </div>
            <div className="space-y-2">
              <Label>Base Unit</Label>
              <Input
                placeholder="e.g. tablet, vial"
                value={productForm.baseUnit}
                onChange={e => setProductForm({...productForm, baseUnit: e.target.value})}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Product Image</Label>
            <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="h-16 w-16 overflow-hidden rounded-xl border border-slate-200 bg-white">
                {productImagePreview ? (
                  <img src={productImagePreview} alt="Product preview" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-slate-300">
                    <PackageIcon className="h-7 w-7" />
                  </div>
                )}
              </div>
              <div className="flex-1 space-y-1.5">
                <Input
                  type="file"
                  accept="image/*"
                  onChange={e => {
                    const file = e.target.files?.[0] || null;
                    setProductImageFile(file);
                    setProductImagePreview(file ? URL.createObjectURL(file) : "");
                  }}
                  className="border-slate-200 bg-white"
                />
                <p className="text-xs text-slate-500">Upload a product image to show in customer and portal views.</p>
              </div>
            </div>
          </div>
          <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100">
            <div className="flex items-center gap-3">
              <Shield className={cn("h-5 w-5", productForm.requiresPrescription ? "text-red-500" : "text-slate-400")} />
              <div>
                <p className="text-sm font-bold">Prescription Required (Rx)</p>
                <p className="text-xs text-slate-500 italic">Mark if legally limited</p>
              </div>
            </div>
            <button
              onClick={() => setProductForm({...productForm, requiresPrescription: !productForm.requiresPrescription})}
              className={cn(
                "relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none",
                productForm.requiresPrescription ? "bg-red-500" : "bg-slate-300"
              )}
            >
              <span className={cn(
                "pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out",
                productForm.requiresPrescription ? "translate-x-5" : "translate-x-0"
              )} />
            </button>
          </div>
          
          {/* Rx Status Indicator */}
          <div className="p-3 rounded-xl bg-purple-50 border border-purple-200">
            <p className="text-xs text-purple-600 font-medium">
              {productForm.requiresPrescription ? (
                <span className="flex items-center gap-1">
                  <Tag className="h-3 w-3" /> This product will be marked as Prescription Required (Rx)
                </span>
              ) : (
                <span className="flex items-center gap-1">
                  <Info className="h-3 w-3" /> This product will be marked as Over the Counter (OTC)
                </span>
              )}
            </p>
          </div>
          <Button onClick={() => setStep(4)} className="w-full bg-[#1e3a5f] hover:bg-[#2a5285] text-white py-6 rounded-xl font-bold">
            Continue to Batch Entry <ChevronRight className="ml-2 h-4 w-4" />
          </Button>
        </div>
      )}
    </div>
  );

  const renderStep4 = () => (
    <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-500">
      <Button variant="ghost" size="sm" onClick={() => setStep(3)} className="flex items-center gap-1 text-slate-500 hover:text-emerald-600">
        <ChevronLeft className="h-4 w-4" /> Back to Product
      </Button>

      <div className="bg-emerald-50/50 p-4 rounded-xl border border-emerald-100 flex items-center justify-between">
        <div>
          <h4 className="font-bold text-emerald-900">{productForm.name}</h4>
          <p className="text-xs text-emerald-700">{productForm.genericName} • {productForm.baseUnit}</p>
        </div>
        <Badge className={productForm.requiresPrescription ? "bg-red-100 text-red-700" : "bg-emerald-100 text-emerald-700"}>
          {productForm.requiresPrescription ? "Rx" : "OTC"}
        </Badge>
      </div>

      <div className="space-y-4">
        {batches.map((b, idx) => (
          <div key={b.id} className="p-4 bg-white rounded-xl border border-slate-200 relative shadow-sm">
            {batches.length > 1 && (
              <button 
                onClick={() => handleRemoveBatchLine(b.id)}
                className="absolute top-2 right-2 text-rose-400 hover:text-rose-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label className="text-[10px] uppercase text-slate-400 font-bold">Batch No</Label>
                <Input 
                  placeholder="e.g. BN001" 
                  value={b.batchNo}
                  onChange={e => updateBatch(b.id, 'batchNo', e.target.value)}
                  className="h-8 text-sm"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-[10px] uppercase text-slate-400 font-bold">Expiry Date</Label>
                <Input 
                  type="date" 
                  value={b.expiryDate}
                  onChange={e => updateBatch(b.id, 'expiryDate', e.target.value)}
                  className="h-8 text-sm"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-[10px] uppercase text-slate-400 font-bold">Qty ({productForm.baseUnit}s)</Label>
                <Input 
                  type="number" 
                  placeholder="0" 
                  value={b.quantity || ""}
                  onChange={e => updateBatch(b.id, 'quantity', e.target.value)}
                  className="h-8 text-sm"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-[10px] uppercase text-slate-400 font-bold">Buy Price</Label>
                <Input 
                  type="number" 
                  placeholder="Tsh" 
                  value={b.buyPrice || ""}
                  onChange={e => updateBatch(b.id, 'buyPrice', e.target.value)}
                  className="h-8 text-sm"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-[10px] uppercase text-slate-400 font-bold">Sell Price</Label>
                <Input 
                  type="number" 
                  placeholder="Tsh" 
                  value={b.sellPrice || ""}
                  onChange={e => updateBatch(b.id, 'sellPrice', e.target.value)}
                  className="h-8 text-sm"
                />
              </div>
            </div>
          </div>
        ))}
        <Button variant="outline" onClick={handleAddBatchLine} className="w-full border-dashed border-slate-300 text-slate-500 hover:bg-slate-50 h-10">
          <Plus className="h-4 w-4 mr-2" /> Add Multiple Batch
        </Button>
      </div>

      <div className="pt-4 flex gap-3">
        <Button variant="ghost" onClick={handleReset} className="flex-1 text-slate-500">Reset All</Button>
        <Button onClick={handleSaveProduct} className="flex-[2] bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-6 shadow-lg shadow-emerald-100">
           Complete & Save to Shelf
        </Button>
      </div>
    </div>
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 min-h-screen bg-slate-50/30 p-6">
      
      {/* LEFT: Guided Wizard (Step-based) */}
      <div className="lg:col-span-2 flex flex-col gap-6">
        <Card className="flex-1 p-6 bg-white rounded-[32px] border-none shadow-xl shadow-slate-200/50 flex flex-col overflow-hidden relative">
          <div className="absolute top-0 left-0 right-0 h-2 bg-emerald-500/10">
            <div 
              className="h-full bg-emerald-500 transition-all duration-500 ease-out" 
              style={{ width: `${(step / 4) * 100}%` }}
            />
          </div>

          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-2xl font-black text-[#1e3a5f] tracking-tight">Add Product</h2>
              <p className="text-xs text-slate-400 font-medium uppercase tracking-widest mt-1">Guided Flow • Step {step} of 4</p>
            </div>
            <div className="h-12 w-12 rounded-2xl bg-emerald-500/10 flex items-center justify-center text-emerald-600">
              <PackageIcon className="h-6 w-6" />
            </div>
          </div>

          {/* Stepper Progress Indicator */}
          <div className="flex items-center gap-2 mb-8">
            {[1, 2, 3, 4].map((s) => (
              <div 
                key={s}
                className={cn(
                  "h-1.5 flex-1 rounded-full transition-all duration-500",
                  step >= s ? "bg-emerald-500" : "bg-slate-100"
                )}
              />
            ))}
          </div>

          <div className="flex-1 overflow-y-auto pr-1 no-scrollbar">
            {step === 1 && renderStep1()}
            {step === 2 && renderStep2()}
            {step === 3 && renderStep3()}
            {step === 4 && renderStep4()}
          </div>

          {step > 1 && (
            <div className="mt-8 pt-6 border-t border-slate-50 flex items-center justify-between">
              <div className="flex -space-x-2">
                {[selectedCategory, selectedSubCategory, selectedProduct].filter(Boolean).map((item: any, i) => (
                  <div key={i} className="h-8 w-8 rounded-full bg-white border-2 border-slate-50 flex items-center justify-center shadow-sm text-sm">
                    {item.icon || (i === 2 ? "💊" : "📦")}
                  </div>
                ))}
              </div>
              <button 
                onClick={handleReset}
                className="text-xs font-bold text-rose-500 hover:text-rose-600 uppercase tracking-wider"
              >
                Cancel & Reset
              </button>
            </div>
          )}
        </Card>
      </div>

      {/* RIGHT: Inventory Dashboard — REDESIGNED */}
      <div className="lg:col-span-3 flex flex-col gap-6">
        <Card className="flex-1 p-6 bg-white rounded-[32px] border-none shadow-xl shadow-slate-200/50 flex flex-col">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-black text-[#1e3a5f] tracking-tight">Inventory</h2>
              <p className="text-xs text-slate-400 font-medium uppercase tracking-widest mt-1">Live Stock Management</p>
            </div>
            <div className="relative w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input 
                placeholder="Search products, categories..." 
                className="pl-10 h-10 bg-slate-50 border-none rounded-xl text-sm"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
              />
            </div>
          </div>

          {/* Summary Stats Bar */}
          {inventory.length > 0 && (
            <div className="grid grid-cols-4 gap-3 mb-6 animate-in fade-in duration-500">
              <div className="p-3 rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-100">
                <div className="flex items-center gap-2 mb-1">
                  <Box className="h-3.5 w-3.5 text-blue-500" />
                  <span className="text-[10px] font-bold text-blue-600 uppercase">Products</span>
                </div>
                <p className="text-xl font-black text-blue-900">{totalItems}</p>
              </div>
              <div className="p-3 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-100">
                <div className="flex items-center gap-2 mb-1">
                  <BarChart3 className="h-3.5 w-3.5 text-emerald-500" />
                  <span className="text-[10px] font-bold text-emerald-600 uppercase">Total Stock</span>
                </div>
                <p className="text-xl font-black text-emerald-900">{totalStock.toLocaleString()}</p>
              </div>
              <div className="p-3 rounded-2xl bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-100">
                <div className="flex items-center gap-2 mb-1">
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
                  <span className="text-[10px] font-bold text-amber-600 uppercase">Low Stock</span>
                </div>
                <p className="text-xl font-black text-amber-900">{lowStockCount}</p>
              </div>
              <div className="p-3 rounded-2xl bg-gradient-to-br from-rose-50 to-pink-50 border border-rose-100">
                <div className="flex items-center gap-2 mb-1">
                  <Sparkles className="h-3.5 w-3.5 text-rose-500" />
                  <span className="text-[10px] font-bold text-rose-600 uppercase">Categories</span>
                </div>
                <p className="text-xl font-black text-rose-900">{allCategories.length}</p>
              </div>
            </div>
          )}

          {/* Category Filter Tabs */}
          {allCategories.length > 0 && (
            <div className="flex items-center gap-2 mb-6 overflow-x-auto no-scrollbar pb-1">
              <button
                onClick={() => setDashCategoryFilter("all")}
                className={cn(
                  "flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-all border",
                  dashCategoryFilter === "all"
                    ? "bg-[#1e3a5f] text-white border-[#1e3a5f] shadow-md"
                    : "bg-white text-slate-500 border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                )}
              >
                <Filter className="h-3 w-3" /> All ({inventory.length})
              </button>
              {allCategories.map(cat => {
                const count = inventory.filter(i => i.category === cat).length;
                return (
                  <button
                    key={cat}
                    onClick={() => setDashCategoryFilter(cat)}
                    className={cn(
                      "flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-all border",
                      dashCategoryFilter === cat
                        ? "bg-emerald-500 text-white border-emerald-500 shadow-md shadow-emerald-100"
                        : "bg-white text-slate-500 border-slate-200 hover:border-emerald-200 hover:bg-emerald-50"
                    )}
                  >
                    <span>{getCategoryIcon(cat)}</span> {cat} ({count})
                  </button>
                );
              })}
            </div>
          )}

          {/* Inventory Items — Grouped by Category → Subcategory */}
          <div className="flex-1 overflow-auto no-scrollbar space-y-6">
            {Object.keys(groupedDashboard).length > 0 ? (
              Object.entries(groupedDashboard).map(([catName, subcats]) => (
                <div key={catName} className="animate-in fade-in slide-in-from-bottom-2 duration-300">
                  {/* Category Header */}
                  <div className="flex items-center gap-3 mb-3">
                    <span className="text-xl">{getCategoryIcon(catName)}</span>
                    <h3 className="font-black text-[#1e3a5f] text-sm uppercase tracking-wider">{catName}</h3>
                    <div className="flex-1 h-px bg-slate-100" />
                    <Badge className="bg-slate-100 text-slate-500 border-none text-[10px]">
                      {Object.values(subcats).flat().length} items
                    </Badge>
                  </div>

                  {/* Subcategory Groups */}
                  {Object.entries(subcats).map(([subName, items]) => (
                    <div key={subName} className="mb-4 ml-4">
                      <div className="flex items-center gap-2 mb-2.5">
                        <Tag className="h-3 w-3 text-slate-400" />
                        <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">{subName}</span>
                        <span className="text-[10px] text-slate-300">({items.length})</span>
                      </div>

                      <div className="space-y-2">
                        {items.map(item => (
                          <div
                            key={item.id}
                            className={cn(
                              "rounded-2xl border transition-all duration-300",
                              expandedItems.has(item.id)
                                ? "border-emerald-200 bg-emerald-50/30 shadow-md shadow-emerald-100/30"
                                : "border-slate-100 bg-white hover:border-slate-200 hover:shadow-sm"
                            )}
                          >
                            {/* Product Row */}
                            <div
                              className="flex items-center gap-3 p-4 cursor-pointer"
                              onClick={() => toggleExpand(item.id)}
                            >
                              <div className={cn(
                                "h-10 w-10 rounded-xl overflow-hidden shrink-0 transition-colors border",
                                expandedItems.has(item.id)
                                  ? "border-emerald-100 bg-emerald-50"
                                  : "border-slate-100 bg-slate-50"
                              )}>
                                {item.image ? (
                                  <img src={item.image} alt={item.name} className="h-full w-full object-cover" />
                                ) : (
                                  <div className={cn(
                                    "flex h-full w-full items-center justify-center",
                                    expandedItems.has(item.id) ? "text-emerald-600" : "text-slate-400"
                                  )}>
                                    <Beaker className="h-5 w-5" />
                                  </div>
                                )}
                              </div>

                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                  <p className="font-bold text-slate-800 text-sm truncate">{item.name}</p>
                                  {item.requiresPrescription && (
                                    <Badge className="bg-red-50 text-red-600 border-none text-[9px] px-1.5 h-4 shrink-0">Rx</Badge>
                                  )}
                                </div>
                                <p className="text-[11px] text-slate-400 font-medium italic truncate">
                                  {item.genericName || "Standard Form"} • {item.baseUnit}
                                </p>
                              </div>

                              <div className="flex items-center gap-4 shrink-0">
                                {/* Stock Status */}
                                <div className="text-right">
                                  <div className="flex items-center gap-1.5 justify-end">
                                    <div className={cn(
                                      "h-2 w-2 rounded-full",
                                      item.stock === 0 ? "bg-rose-500" : item.stock <= 10 ? "bg-amber-500 animate-pulse" : "bg-emerald-500"
                                    )} />
                                    <span className={cn(
                                      "text-sm font-black",
                                      item.stock === 0 ? "text-rose-600" : item.stock <= 10 ? "text-amber-600" : "text-slate-700"
                                    )}>
                                      {item.stock.toLocaleString()}
                                    </span>
                                  </div>
                                  <p className="text-[10px] text-slate-400 font-medium">{item.baseUnit}s</p>
                                </div>

                                {/* Price */}
                                <div className="text-right min-w-[80px]">
                                  <p className="font-black text-emerald-600 text-sm">{Number(item.price).toLocaleString()} TZS</p>
                                  <p className="text-[10px] text-slate-300 font-bold">{item.batches.length} batch{item.batches.length !== 1 ? "es" : ""}</p>
                                </div>

                                <ChevronDown className={cn(
                                  "h-4 w-4 text-slate-300 transition-transform duration-300",
                                  expandedItems.has(item.id) && "rotate-180 text-emerald-500"
                                )} />
                              </div>
                            </div>

                            {/* Expanded Details */}
                            {expandedItems.has(item.id) && (
                              <div className="border-t border-emerald-100 p-4 space-y-4 animate-in fade-in slide-in-from-top-2 duration-300">
                                {/* Product Info Row */}
                                <div className="grid grid-cols-3 gap-3">
                                  <div className="p-2.5 rounded-xl bg-white border border-slate-100">
                                    <p className="text-[9px] uppercase text-slate-400 font-bold mb-0.5">Category</p>
                                    <p className="text-xs font-bold text-slate-700">{item.category}</p>
                                  </div>
                                  <div className="p-2.5 rounded-xl bg-white border border-slate-100">
                                    <p className="text-[9px] uppercase text-slate-400 font-bold mb-0.5">Subcategory</p>
                                    <p className="text-xs font-bold text-slate-700">{item.subcategory}</p>
                                  </div>
                                  <div className="p-2.5 rounded-xl bg-white border border-slate-100">
                                    <p className="text-[9px] uppercase text-slate-400 font-bold mb-0.5">Stock Breakdown</p>
                                    <p className="text-xs font-bold text-slate-700">
                                      {formatStockBreakdown(item.stock, item.packagingLevels, item.baseUnit)}
                                    </p>
                                  </div>
                                </div>

                                {/* Batches Table */}
                                {item.batches.length > 0 && (
                                  <div>
                                    <p className="text-[10px] uppercase text-slate-400 font-bold mb-2 flex items-center gap-1.5">
                                      <Layers className="h-3 w-3" /> Batch Details
                                    </p>
                                    <div className="rounded-xl border border-slate-100 overflow-hidden">
                                      <table className="w-full text-xs">
                                        <thead>
                                          <tr className="bg-slate-50/80">
                                            <th className="text-left p-2.5 font-bold text-slate-400 text-[10px] uppercase">Batch</th>
                                            <th className="text-left p-2.5 font-bold text-slate-400 text-[10px] uppercase">Expiry</th>
                                            <th className="text-right p-2.5 font-bold text-slate-400 text-[10px] uppercase">Qty</th>
                                            <th className="text-right p-2.5 font-bold text-slate-400 text-[10px] uppercase">Buy</th>
                                            <th className="text-right p-2.5 font-bold text-slate-400 text-[10px] uppercase">Sell</th>
                                            <th className="text-right p-2.5 font-bold text-slate-400 text-[10px] uppercase">Margin</th>
                                          </tr>
                                        </thead>
                                        <tbody>
                                          {item.batches.map((batch, bi) => {
                                            const margin = batch.sellPrice > 0 && batch.buyPrice > 0
                                              ? Math.round(((batch.sellPrice - batch.buyPrice) / batch.sellPrice) * 100)
                                              : 0;
                                            return (
                                              <tr key={batch.id} className={cn(
                                                "border-t border-slate-50 transition-colors",
                                                isExpired(batch.expiryDate) ? "bg-rose-50/50" :
                                                isExpiringSoon(batch.expiryDate) ? "bg-amber-50/50" : "hover:bg-slate-50/50"
                                              )}>
                                                <td className="p-2.5 font-bold text-slate-700">{batch.batchNo}</td>
                                                <td className="p-2.5">
                                                  <div className="flex items-center gap-1.5">
                                                    <Calendar className={cn(
                                                      "h-3 w-3",
                                                      isExpired(batch.expiryDate) ? "text-rose-500" :
                                                      isExpiringSoon(batch.expiryDate) ? "text-amber-500" : "text-slate-400"
                                                    )} />
                                                    <span className={cn(
                                                      "font-medium",
                                                      isExpired(batch.expiryDate) ? "text-rose-600 line-through" :
                                                      isExpiringSoon(batch.expiryDate) ? "text-amber-600" : "text-slate-600"
                                                    )}>
                                                      {batch.expiryDate || "N/A"}
                                                    </span>
                                                    {isExpired(batch.expiryDate) && (
                                                      <Badge className="bg-rose-100 text-rose-700 border-none text-[8px] px-1 h-3.5">EXPIRED</Badge>
                                                    )}
                                                    {isExpiringSoon(batch.expiryDate) && !isExpired(batch.expiryDate) && (
                                                      <Badge className="bg-amber-100 text-amber-700 border-none text-[8px] px-1 h-3.5">SOON</Badge>
                                                    )}
                                                  </div>
                                                </td>
                                                <td className="p-2.5 text-right font-black text-slate-700">{batch.quantity}</td>
                                                <td className="p-2.5 text-right text-slate-500">{Number(batch.buyPrice).toLocaleString()}</td>
                                                <td className="p-2.5 text-right font-bold text-emerald-600">{Number(batch.sellPrice).toLocaleString()}</td>
                                                <td className="p-2.5 text-right">
                                                  <Badge className={cn(
                                                    "border-none text-[9px] px-1.5 h-4",
                                                    margin >= 30 ? "bg-emerald-100 text-emerald-700" :
                                                    margin >= 15 ? "bg-blue-100 text-blue-700" : "bg-slate-100 text-slate-500"
                                                  )}>
                                                    {margin}%
                                                  </Badge>
                                                </td>
                                              </tr>
                                            );
                                          })}
                                        </tbody>
                                      </table>
                                    </div>
                                  </div>
                                )}

                                {/* Edit / Quick Update Row */}
                                {editingItem === item.id ? (
                                  <div className="bg-blue-50 p-3 rounded-xl border border-blue-200 animate-in zoom-in-95 duration-200 space-y-3">
                                    <div className="flex items-center gap-3 rounded-xl border border-blue-100 bg-white p-3">
                                      <div className="h-14 w-14 overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                                        {editImagePreview || item.image ? (
                                          <img
                                            src={editImagePreview || item.image}
                                            alt={item.name}
                                            className="h-full w-full object-cover"
                                          />
                                        ) : (
                                          <div className="flex h-full w-full items-center justify-center text-slate-300">
                                            <PackageIcon className="h-6 w-6" />
                                          </div>
                                        )}
                                      </div>
                                      <div className="flex-1 space-y-1">
                                        <Label className="text-[10px] uppercase text-blue-500 font-bold">Product Image</Label>
                                        <Input
                                          type="file"
                                          accept="image/*"
                                          onChange={e => {
                                            const file = e.target.files?.[0] || null;
                                            setEditImageFile(file);
                                            setEditImagePreview(file ? URL.createObjectURL(file) : (item.image || ""));
                                          }}
                                          className="h-8 text-sm bg-white"
                                        />
                                      </div>
                                    </div>
                                    <div className="flex items-end gap-3">
                                      <div className="flex-1 space-y-1">
                                        <Label className="text-[10px] uppercase text-blue-500 font-bold">Stock Qty</Label>
                                        <Input
                                          type="number"
                                          value={editForm.stock || ""}
                                          onChange={e => setEditForm({ ...editForm, stock: Number(e.target.value) })}
                                          className="h-8 text-sm bg-white"
                                        />
                                      </div>
                                      <div className="flex-1 space-y-1">
                                        <Label className="text-[10px] uppercase text-blue-500 font-bold">Sell Price (TZS)</Label>
                                        <Input
                                          type="number"
                                          value={editForm.price || ""}
                                          onChange={e => setEditForm({ ...editForm, price: Number(e.target.value) })}
                                          className="h-8 text-sm bg-white"
                                        />
                                      </div>
                                      <Button size="sm" onClick={() => handleSaveEdit(item.id)} className="bg-blue-600 hover:bg-blue-700 text-white h-8 px-4">
                                        <CheckCircle2 className="h-3.5 w-3.5 mr-1" /> Save
                                      </Button>
                                      <Button size="sm" variant="ghost" onClick={() => setEditingItem(null)} className="h-8 text-slate-500">
                                        Cancel
                                      </Button>
                                    </div>
                                  </div>
                                ) : (
                                  <div className="flex items-center gap-2">
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => handleStartEdit(item)}
                                      className="flex-1 h-8 text-blue-600 border-blue-200 bg-blue-50 hover:bg-blue-100 text-xs font-bold"
                                    >
                                      <Edit3 className="h-3 w-3 mr-1.5" /> Quick Update
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => handleAddNewBatch(item.id)}
                                      className="flex-1 h-8 text-emerald-600 border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-xs font-bold"
                                    >
                                      <Plus className="h-3 w-3 mr-1.5" /> Add Batch
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => handleDeleteItem(item.id)}
                                      className="h-8 text-rose-500 border-rose-200 bg-rose-50 hover:bg-rose-100 text-xs"
                                    >
                                      <Trash2 className="h-3 w-3" />
                                    </Button>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ))
            ) : (
              <div className="flex-1 flex items-center justify-center py-20">
                <div className="max-w-[240px] mx-auto space-y-4 text-center">
                  <div className="h-20 w-20 bg-gradient-to-br from-slate-50 to-slate-100 rounded-full flex items-center justify-center mx-auto shadow-inner">
                    <Layers className="h-10 w-10 text-slate-200" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-500 mb-1">
                      {searchTerm ? "No matches found" : "Your pharmacy shelf is empty"}
                    </p>
                    <p className="text-xs text-slate-400">
                      {searchTerm
                        ? `No products match "${searchTerm}". Try a different search term.`
                        : "Start adding products from the wizard on the left to build your inventory!"}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
