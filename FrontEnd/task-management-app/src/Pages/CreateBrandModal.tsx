// components/brands/modals/CreateBrandModal.tsx
import React, { useState } from 'react';
import { X, Upload, Building } from 'lucide-react';
import toast from 'react-hot-toast';

interface CreateBrandModalProps {
    isOpen: boolean;
    onClose: () => void;
    onCreate: (brandData: any) => Promise<void>;
    onBulkCreate: (brands: any[]) => Promise<void>;
    companies: string[];
}

const CreateBrandModal: React.FC<CreateBrandModalProps> = ({
    isOpen,
    onClose,
    onCreate,
    onBulkCreate,
    companies,
}) => {
    const [mode, setMode] = useState<'single' | 'bulk'>('single');
    const [formData, setFormData] = useState({
        name: '',
        company: '',
        description: '',
        status: 'active' as const,
        website: '',
        logo: '' as string,
    });
    const [logoPreview, setLogoPreview] = useState<string>('');
    const [isLoading, setIsLoading] = useState(false);
    const [bulkText, setBulkText] = useState('');

    if (!isOpen) return null;

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (file.size > 5 * 1024 * 1024) {
            toast.error('File size should be less than 5MB');
            return;
        }

        if (!file.type.startsWith('image/')) {
            toast.error('Please upload an image file');
            return;
        }

        const reader = new FileReader();
        reader.onloadend = () => {
            const result = reader.result as string;
            setLogoPreview(result);
            setFormData(prev => ({ ...prev, logo: result }));
        };
        reader.readAsDataURL(file);
    };

    const removeLogo = () => {
        setLogoPreview('');
        setFormData(prev => ({ ...prev, logo: '' }));
    };

    const closeAndReset = () => {
        setMode('single');
        setIsLoading(false);
        setBulkText('');
        setFormData({
            name: '',
            company: '',
            description: '',
            status: 'active',
            website: '',
            logo: '',
        });
        setLogoPreview('');
        onClose();
    };

    const splitCsvLine = (line: string) => {
        const result: string[] = [];
        let current = '';
        let inQuotes = false;
        for (let i = 0; i < line.length; i++) {
            const ch = line[i];
            if (ch === '"') {
                inQuotes = !inQuotes;
                continue;
            }
            if (ch === ',' && !inQuotes) {
                result.push(current.trim());
                current = '';
                continue;
            }
            current += ch;
        }
        result.push(current.trim());
        return result;
    };

    const parseBulkInput = (text: string) => {
        const rawLines = (text || '')
            .split(/\r?\n/)
            .map(l => l.trim())
            .filter(Boolean);

        if (!rawLines.length) return [];

        const firstParts = splitCsvLine(rawLines[0]).map(p => p.toLowerCase());
        const looksLikeHeader = firstParts.includes('name') || firstParts.includes('company') || firstParts.includes('status');

        if (looksLikeHeader) {
            const headers = firstParts;
            return rawLines.slice(1).map(line => {
                const parts = splitCsvLine(line);
                const obj: any = {
                    name: '',
                    company: '',
                    description: '',
                    category: 'Other',
                    website: '',
                    status: 'active',
                    logo: '',
                };

                headers.forEach((h, idx) => {
                    const v = (parts[idx] || '').trim();
                    if (!v) return;
                    if (h === 'name') obj.name = v;
                    if (h === 'company') obj.company = v;
                    if (h === 'description') obj.description = v;
                    if (h === 'category') obj.category = v;
                    if (h === 'website') obj.website = v;
                    if (h === 'status') obj.status = v;
                    if (h === 'logo') obj.logo = v;
                });

                return obj;
            }).filter(b => Boolean(b.name));
        }

        return rawLines.map(line => {
            const parts = splitCsvLine(line);
            const name = (parts[0] || '').trim();
            const company = (parts[1] || '').trim();
            return {
                name,
                company,
                description: parts[2] || '',
                status: (parts[3] || 'active').trim(),
                category: (parts[4] || 'Other').trim(),
                website: (parts[5] || '').trim(),
                logo: (parts[6] || '').trim(),
            };
        }).filter(b => Boolean(b.name));
    };

    const handleBulkFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (file.size > 2 * 1024 * 1024) {
            toast.error('Bulk file should be less than 2MB');
            return;
        }

        const reader = new FileReader();
        reader.onloadend = () => {
            const content = (reader.result as string) || '';
            setBulkText(content);
        };
        reader.readAsText(file);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);

        try {
            if (mode === 'single') {
                const payload = {
                    ...formData,
                    logo: formData.logo || undefined,
                };
                await onCreate(payload);
                closeAndReset();
                return;
            }

            const parsed = parseBulkInput(bulkText);
            if (!parsed.length) {
                toast.error('No valid brands found for bulk add');
                return;
            }

            await onBulkCreate(parsed);
            closeAndReset();
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 overflow-y-auto">
            <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
                {/* Background overlay */}
                <div className="fixed inset-0 transition-opacity bg-gray-500 bg-opacity-75" onClick={onClose} />

                {/* Modal */}
                <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
                    <div className="px-4 pt-5 pb-4 bg-white sm:p-6 sm:pb-4">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-lg font-semibold text-gray-900">Create New Brand</h3>
                            <button
                                onClick={closeAndReset}
                                className="p-1 text-gray-400 hover:text-gray-500"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <div className="flex items-center gap-2 mb-4">
                            <button
                                type="button"
                                onClick={() => setMode('single')}
                                className={`flex-1 px-3 py-2 rounded-lg text-sm font-medium border ${
                                    mode === 'single'
                                        ? 'bg-blue-600 text-white border-blue-600'
                                        : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                                }`}
                            >
                                Single Add
                            </button>
                            <button
                                type="button"
                                onClick={() => setMode('bulk')}
                                className={`flex-1 px-3 py-2 rounded-lg text-sm font-medium border ${
                                    mode === 'bulk'
                                        ? 'bg-blue-600 text-white border-blue-600'
                                        : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                                }`}
                            >
                                Bulk Add
                            </button>
                        </div>

                        <form onSubmit={handleSubmit}>
                            <div className="space-y-4">
                                {mode === 'single' ? (
                                    <>
                                        {/* Logo Upload */}
                                        <div className="flex items-center justify-center">
                                            <div className="relative">
                                                {logoPreview ? (
                                                    <>
                                                        <img src={logoPreview} alt="Logo preview" className="h-24 w-24 rounded-lg object-cover" />
                                                        <button
                                                            type="button"
                                                            onClick={removeLogo}
                                                            className="absolute -top-2 -right-2 bg-red-500 text-white p-1 rounded-full hover:bg-red-600"
                                                        >
                                                            <X className="h-3 w-3" />
                                                        </button>
                                                    </>
                                                ) : (
                                                    <div className="h-24 w-24 bg-gray-100 rounded-lg flex items-center justify-center">
                                                        <Building className="h-12 w-12 text-gray-400" />
                                                    </div>
                                                )}
                                                <label className="absolute bottom-0 right-0 bg-blue-600 text-white p-1 rounded-full cursor-pointer">
                                                    <Upload className="h-4 w-4" />
                                                    <input
                                                        type="file"
                                                        className="hidden"
                                                        accept="image/*"
                                                        onChange={handleLogoChange}
                                                    />
                                                </label>
                                            </div>
                                        </div>

                                        {/* Brand Name */}
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                                Brand Name *
                                            </label>
                                            <input
                                                type="text"
                                                name="name"
                                                value={formData.name}
                                                onChange={handleInputChange}
                                                required
                                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                                placeholder="Enter brand name"
                                            />
                                        </div>

                                        {/* Company */}
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                                Company
                                            </label>
                                            {Array.isArray(companies) && companies.length > 0 ? (
                                                <select
                                                    name="company"
                                                    value={formData.company}
                                                    onChange={handleInputChange}
                                                    required
                                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                                >
                                                    <option value="" disabled>
                                                        Select company
                                                    </option>
                                                    {companies.map(company => (
                                                        <option key={company} value={company}>
                                                            {company}
                                                        </option>
                                                    ))}
                                                </select>
                                            ) : (
                                                <input
                                                    type="text"
                                                    name="company"
                                                    value={formData.company}
                                                    onChange={handleInputChange}
                                                    required
                                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                                    placeholder="Enter company name"
                                                />
                                            )}
                                        </div>

                                        {/* Description */}
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                                Description
                                            </label>
                                            <textarea
                                                name="description"
                                                value={formData.description}
                                                onChange={handleInputChange}
                                                rows={3}
                                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                                placeholder="Enter brand description"
                                            />
                                        </div>

                                        {/* Status */}
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                                Status
                                            </label>
                                            <select
                                                name="status"
                                                value={formData.status}
                                                onChange={handleInputChange}
                                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                            >
                                                <option value="active">Active</option>
                                                <option value="inactive">Inactive</option>
                                                <option value="archived">Archived</option>
                                            </select>
                                        </div>

                                        {/* Website */}
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                                Website
                                            </label>
                                            <input
                                                type="url"
                                                name="website"
                                                value={formData.website}
                                                onChange={handleInputChange}
                                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                                placeholder="https://example.com"
                                            />
                                        </div>
                                    </>
                                ) : (
                                    <>
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                                Upload CSV/TXT
                                            </label>
                                            <input
                                                type="file"
                                                accept=".csv,.txt"
                                                onChange={handleBulkFileChange}
                                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                            />
                                            <p className="text-xs text-gray-500 mt-2">
                                                CSV formats supported:
                                                <br />
                                                1) With header: name,company,description,status,category,website,logo
                                                <br />
                                                2) Without header: name,company,description,status,category,website,logo
                                            </p>
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                                Paste List
                                            </label>
                                            <textarea
                                                value={bulkText}
                                                onChange={(e) => setBulkText(e.target.value)}
                                                rows={8}
                                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                                placeholder="Example:\nBrand A,Company A\nBrand B,Company B"
                                            />
                                            <div className="text-xs text-gray-500 mt-2">
                                                {parseBulkInput(bulkText).length} brands ready to import
                                            </div>
                                        </div>
                                    </>
                                )}
                            </div>

                            {/* Actions */}
                            <div className="mt-6 flex justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={closeAndReset}
                                    className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50"
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    disabled={isLoading}
                                    className="px-4 py-2 border border-transparent rounded-lg bg-blue-600 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {isLoading ? 'Saving...' : mode === 'single' ? 'Create Brand' : 'Bulk Add Brands'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CreateBrandModal;