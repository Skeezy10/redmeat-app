'use client';

import { useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { REGIONS, CATEGORIES } from '@/lib/constants';
import { formatDate } from '@/lib/utils';
import { Region, Category } from '@/lib/types';
import { 
  Upload, 
  FileText, 
  CheckCircle, 
  AlertCircle, 
  Download, 
  Trash2,
  Edit2,
  ArrowRight,
  Info,
  FileSpreadsheet
} from 'lucide-react';
import Link from 'next/link';
import { GridEditor } from '@/components/grids/GridEditor';

interface UploadedGrid {
  id: string;
  name: string;
  category: Category;
  region: Region;
  uploadedAt: Date;
  rowCount: number;
  status: 'active' | 'processing' | 'error';
}

export default function GridsPage() {
  const [uploadedGrids, setUploadedGrids] = useState<UploadedGrid[]>([]);
  const [dragActive, setDragActive] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Handle file drop
  const handleDrop = useCallback(async (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    setUploadError(null);
    
    const files = Array.from(e.dataTransfer.files);
    const csvFiles = files.filter(f => f.name.endsWith('.csv'));
    
    if (csvFiles.length === 0) {
      setUploadError('Please upload CSV files only');
      return;
    }
    
    for (const file of csvFiles) {
      try {
        const formData = new FormData();
        formData.append('file', file);
        
        const response = await fetch('/api/upload', {
          method: 'POST',
          body: formData,
        });
        
        if (!response.ok) {
          throw new Error('Upload failed');
        }
        
        const result = await response.json();
        
        // Add to list
        const newGrid: UploadedGrid = {
          id: Date.now().toString(),
          name: file.name,
          category: result.category || 'cattle',
          region: result.region || 'NSW',
          uploadedAt: new Date(),
          rowCount: result.rowCount || 0,
          status: 'active',
        };
        
        setUploadedGrids(prev => [newGrid, ...prev]);
        
      } catch (error) {
        setUploadError(`Failed to upload ${file.name}`);
      }
    }
  }, []);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const deleteGrid = (id: string) => {
    setUploadedGrids(prev => prev.filter(g => g.id !== id));
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Info Banner */}
      <div className="bg-blue-50 border-b border-blue-200 px-4 py-2">
        <div className="max-w-6xl mx-auto flex items-center gap-2 text-blue-800 text-sm">
          <Info className="h-4 w-4" />
          <span>
            <strong>Grid Editor</strong> is now the primary way to manage processor pricing. 
            CSV upload is available as an optional import method.
          </span>
        </div>
      </div>

      <div className="max-w-6xl mx-auto p-6 space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
            <FileSpreadsheet className="h-8 w-8" />
            Grid Manager
          </h1>
          <p className="text-gray-600 mt-1">
            Manage your processor pricing grids. Edit directly or import from CSV.
          </p>
        </div>

        {/* Tabs: Editor (Primary) vs Upload (Secondary) */}
        <Tabs defaultValue="editor">
          <TabsList className="grid w-full max-w-md grid-cols-2">
            <TabsTrigger value="editor" className="flex items-center gap-2">
              <Edit2 className="h-4 w-4" />
              Grid Editor
              <Badge variant="secondary" className="ml-1 text-xs">Primary</Badge>
            </TabsTrigger>
            <TabsTrigger value="upload" className="flex items-center gap-2">
              <Upload className="h-4 w-4" />
              CSV Import
            </TabsTrigger>
          </TabsList>

          {/* ===== GRID EDITOR TAB (PRIMARY) ===== */}
          <TabsContent value="editor" className="mt-6">
            <GridEditor />
          </TabsContent>

          {/* ===== CSV UPLOAD TAB (SECONDARY) ===== */}
          <TabsContent value="upload" className="mt-6 space-y-6">
            {/* Upload Zone */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Import from CSV</CardTitle>
                <CardDescription>
                  Upload processor grids or saleyard data as CSV files. 
                  This supplements the Grid Editor.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div
                  onDragEnter={handleDrag}
                  onDragLeave={handleDrag}
                  onDragOver={handleDrag}
                  onDrop={handleDrop}
                  className={`
                    border-2 border-dashed rounded-lg p-8 text-center transition-colors
                    ${dragActive 
                      ? 'border-blue-500 bg-blue-50' 
                      : 'border-gray-300 hover:border-gray-400'
                    }
                  `}
                >
                  <Upload className={`h-12 w-12 mx-auto mb-4 ${dragActive ? 'text-blue-500' : 'text-gray-400'}`} />
                  <p className="text-lg font-medium text-gray-700">
                    Drag and drop CSV files here
                  </p>
                  <p className="text-sm text-gray-500 mt-1">
                    or click to browse
                  </p>
                  <input
                    type="file"
                    accept=".csv"
                    multiple
                    onChange={(e) => {
                      if (e.target.files) {
                        const dataTransfer = new DataTransfer();
                        Array.from(e.target.files).forEach(f => dataTransfer.items.add(f));
                        handleDrop({ 
                          preventDefault: () => {}, 
                          dataTransfer 
                        } as any);
                      }
                    }}
                    className="hidden"
                    id="file-upload"
                  />
                  <label 
                    htmlFor="file-upload"
                    className="mt-4 inline-block px-4 py-2 bg-gray-100 text-gray-700 rounded-md cursor-pointer hover:bg-gray-200"
                  >
                    Browse Files
                  </label>
                </div>

                {uploadError && (
                  <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-md flex items-center gap-2 text-red-700">
                    <AlertCircle className="h-5 w-5" />
                    {uploadError}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Uploaded Files */}
            {uploadedGrids.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Uploaded Files</CardTitle>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>File Name</TableHead>
                        <TableHead>Category</TableHead>
                        <TableHead>Region</TableHead>
                        <TableHead>Rows</TableHead>
                        <TableHead>Uploaded</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {uploadedGrids.map((grid) => (
                        <TableRow key={grid.id}>
                          <TableCell className="font-medium">
                            <div className="flex items-center gap-2">
                              <FileText className="h-4 w-4 text-gray-400" />
                              {grid.name}
                            </div>
                          </TableCell>
                          <TableCell className="capitalize">{grid.category}</TableCell>
                          <TableCell>{grid.region}</TableCell>
                          <TableCell>{grid.rowCount}</TableCell>
                          <TableCell>{formatDate(grid.uploadedAt)}</TableCell>
                          <TableCell>
                            {grid.status === 'active' && (
                              <Badge variant="success" className="flex items-center gap-1 w-fit">
                                <CheckCircle className="h-3 w-3" />
                                Active
                              </Badge>
                            )}
                            {grid.status === 'processing' && (
                              <Badge variant="secondary">Processing</Badge>
                            )}
                            {grid.status === 'error' && (
                              <Badge variant="destructive">Error</Badge>
                            )}
                          </TableCell>
                          <TableCell>
                            <Button 
                              variant="ghost" 
                              size="sm"
                              onClick={() => deleteGrid(grid.id)}
                            >
                              <Trash2 className="h-4 w-4 text-red-500" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            )}

            {/* CSV Format Guide */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">CSV Format Guide</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <h4 className="font-medium mb-2">Grid CSV Format</h4>
                    <div className="bg-gray-50 p-3 rounded-md font-mono text-sm overflow-x-auto">
                      <p>grade,price,weight_min,weight_max,conditions</p>
                      <p>Heavy Steer,680,320,380,MSA</p>
                      <p>Medium Steer,700,280,320,MSA</p>
                    </div>
                  </div>
                  
                  <div>
                    <h4 className="font-medium mb-2">Saleyard CSV Format</h4>
                    <div className="bg-gray-50 p-3 rounded-md font-mono text-sm overflow-x-auto">
                      <p>date,region,category,saleyard_name,avg_price,head_count</p>
                      <p>2024-01-15,NSW,cattle,Dubbo,672,1250</p>
                      <p>2024-01-15,VIC,lamb,Ballarat,810,3200</p>
                    </div>
                  </div>
                  
                  <div className="flex gap-4">
                    <a 
                      href="/templates/grid_template.csv" 
                      download
                      className="text-blue-600 hover:underline flex items-center gap-1 text-sm"
                    >
                      <Download className="h-4 w-4" />
                      Download Grid Template
                    </a>
                    <a 
                      href="/templates/saleyard_template.csv" 
                      download
                      className="text-blue-600 hover:underline flex items-center gap-1 text-sm"
                    >
                      <Download className="h-4 w-4" />
                      Download Saleyard Template
                    </a>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Navigation */}
        <div className="flex justify-between items-center text-sm">
          <Link href="/" className="text-blue-600 hover:underline flex items-center gap-1">
            ← Back to Dashboard
          </Link>
          <Link href="/scanner" className="text-blue-600 hover:underline flex items-center gap-1">
            View Scanner <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
