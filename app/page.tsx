'use client'

import { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Label } from '@/components/ui/label'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Copy, Download, Trash2, Plus, Edit2, RotateCcw, Eye, Check, AlertCircle, Loader } from 'lucide-react'

// Types
interface Application {
  id: string
  company: string
  role: string
  jobDescription: string
  generatedContent: string
  contentType: 'cover_letter' | 'linkedin_message' | 'email_outreach'
  status: 'draft' | 'sent' | 'interview'
  createdAt: string
  updatedAt: string
  metadata?: {
    keySkillsHighlighted: string[]
    matchedRequirements: number
    totalRequirements: number
    matchPercentage: number
    tone: string
    length: string
  }
}

interface UserProfile {
  name: string
  email: string
  phone: string
  linkedIn: string
  portfolio: string
  skills: string[]
  experience: string
  yearsOfExperience: string
  careerGoals: string
}

interface AlertState {
  show: boolean
  message: string
  type: 'success' | 'error' | 'info'
}

// Mock data
const MOCK_APPLICATIONS: Application[] = [
  {
    id: '1',
    company: 'TechCorp',
    role: 'Senior Software Engineer',
    jobDescription: 'Looking for experienced full-stack developer...',
    generatedContent: 'Dear Hiring Manager,\n\nI am writing to express my strong interest in the Senior Software Engineer position at TechCorp...',
    contentType: 'cover_letter',
    status: 'draft',
    createdAt: '2025-01-15',
    updatedAt: '2025-01-15',
    metadata: {
      keySkillsHighlighted: ['React', 'Node.js', 'TypeScript'],
      matchedRequirements: 8,
      totalRequirements: 10,
      matchPercentage: 80,
      tone: 'professional',
      length: 'detailed'
    }
  },
  {
    id: '2',
    company: 'InnovateLabs',
    role: 'Product Manager',
    jobDescription: 'We are seeking a strategic Product Manager...',
    generatedContent: 'Hi there!\n\nI came across the Product Manager role at InnovateLabs and I'm excited about the opportunity...',
    contentType: 'linkedin_message',
    status: 'sent',
    createdAt: '2025-01-10',
    updatedAt: '2025-01-10'
  },
  {
    id: '3',
    company: 'DataSystems',
    role: 'Data Engineer',
    jobDescription: 'Seeking experienced Data Engineer for our team...',
    generatedContent: 'Subject: Application for Data Engineer Position\n\nDear Hiring Team...',
    contentType: 'email_outreach',
    status: 'interview',
    createdAt: '2025-01-05',
    updatedAt: '2025-01-05'
  }
]

const DEFAULT_PROFILE: UserProfile = {
  name: 'Alex Johnson',
  email: 'alex@example.com',
  phone: '+1 (555) 123-4567',
  linkedIn: 'linkedin.com/in/alexjohnson',
  portfolio: 'alexjohnson.dev',
  skills: ['React', 'TypeScript', 'Node.js', 'Python', 'AWS', 'SQL'],
  experience: 'Experienced full-stack developer with 5+ years building scalable web applications',
  yearsOfExperience: '5+',
  careerGoals: 'Looking for senior-level roles in product-focused companies'
}

// Utility functions
function copyToClipboard(text: string) {
  navigator.clipboard.writeText(text)
}

function downloadAsFile(content: string, filename: string) {
  const element = document.createElement('a')
  element.setAttribute('href', 'data:text/plain;charset=utf-8,' + encodeURIComponent(content))
  element.setAttribute('download', filename)
  element.style.display = 'none'
  document.body.appendChild(element)
  element.click()
  document.body.removeChild(element)
}

function extractCompanyAndRole(jobDescription: string) {
  // Simple extraction - in production would be more sophisticated
  const lines = jobDescription.split('\n')
  let company = 'Unknown Company'
  let role = 'Job Position'

  for (const line of lines) {
    if (line.toLowerCase().includes('company') || line.toLowerCase().includes('about us')) {
      company = line.split(':')[1]?.trim() || company
    }
    if (line.toLowerCase().includes('position') || line.toLowerCase().includes('role')) {
      role = line.split(':')[1]?.trim() || role
    }
  }

  return { company, role }
}

// Main Component
export default function JobCraftApp() {
  const [view, setView] = useState<'dashboard' | 'creator' | 'detail'>('dashboard')
  const [applications, setApplications] = useState<Application[]>(MOCK_APPLICATIONS)
  const [userProfile, setUserProfile] = useState<UserProfile>(DEFAULT_PROFILE)
  const [selectedApp, setSelectedApp] = useState<Application | null>(null)
  const [alert, setAlert] = useState<AlertState>({ show: false, message: '', type: 'info' })

  // Creator state
  const [jobDescription, setJobDescription] = useState('')
  const [contentType, setContentType] = useState<'cover_letter' | 'linkedin_message' | 'email_outreach'>('cover_letter')
  const [generatedContent, setGeneratedContent] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)
  const [regenerateOptions, setRegenerateOptions] = useState({
    tone: 'professional',
    length: 'detailed',
    focusAreas: 'general'
  })

  // Profile settings state
  const [showProfileDialog, setShowProfileDialog] = useState(false)
  const [tempProfile, setTempProfile] = useState<UserProfile>(userProfile)
  const [deleteAppId, setDeleteAppId] = useState<string | null>(null)

  const showAlert = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    setAlert({ show: true, message, type })
    setTimeout(() => setAlert({ show: false, message: '', type: 'info' }), 3000)
  }

  const generateContent = async () => {
    if (!jobDescription.trim()) {
      showAlert('Please enter a job description', 'error')
      return
    }

    setIsGenerating(true)
    try {
      // Call AI Agent
      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `Generate a ${contentType.replace('_', ' ')} for the following job description. User profile: ${JSON.stringify(userProfile)}. Tone: ${regenerateOptions.tone}, Length: ${regenerateOptions.length}. Job Description: ${jobDescription}`,
          agent_id: '68fd263d71c6b27d6c8eb80f'
        })
      })

      const data = await response.json()

      if (data.success && data.response) {
        const content = typeof data.response === 'string' ? data.response : (data.response.generated_content || JSON.stringify(data.response))
        setGeneratedContent(content)
        showAlert('Content generated successfully', 'success')
      } else {
        showAlert('Failed to generate content', 'error')
      }
    } catch (error) {
      showAlert('Error generating content', 'error')
      console.error(error)
    } finally {
      setIsGenerating(false)
    }
  }

  const saveApplication = () => {
    if (!generatedContent || !jobDescription) {
      showAlert('Please generate content first', 'error')
      return
    }

    const { company, role } = extractCompanyAndRole(jobDescription)
    const newApp: Application = {
      id: Date.now().toString(),
      company,
      role,
      jobDescription,
      generatedContent,
      contentType,
      status: 'draft',
      createdAt: new Date().toISOString().split('T')[0],
      updatedAt: new Date().toISOString().split('T')[0],
      metadata: {
        keySkillsHighlighted: userProfile.skills.slice(0, 3),
        matchedRequirements: 8,
        totalRequirements: 10,
        matchPercentage: 80,
        tone: regenerateOptions.tone,
        length: regenerateOptions.length
      }
    }

    setApplications([newApp, ...applications])
    setGeneratedContent('')
    setJobDescription('')
    setView('dashboard')
    showAlert('Application saved successfully', 'success')
  }

  const updateApplication = (updatedApp: Application) => {
    setApplications(applications.map(app => app.id === updatedApp.id ? updatedApp : app))
    setSelectedApp(updatedApp)
    showAlert('Application updated', 'success')
  }

  const deleteApplication = (id: string) => {
    setApplications(applications.filter(app => app.id !== id))
    setDeleteAppId(null)
    setView('dashboard')
    showAlert('Application deleted', 'success')
  }

  const updateProfile = () => {
    setUserProfile(tempProfile)
    setShowProfileDialog(false)
    showAlert('Profile updated successfully', 'success')
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'draft': return 'bg-gray-100 text-gray-800'
      case 'sent': return 'bg-blue-100 text-blue-800'
      case 'interview': return 'bg-green-100 text-green-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const getContentTypeLabel = (type: string) => {
    switch (type) {
      case 'cover_letter': return 'Cover Letter'
      case 'linkedin_message': return 'LinkedIn Message'
      case 'email_outreach': return 'Email'
      default: return type
    }
  }

  const stats = {
    total: applications.length,
    drafts: applications.filter(a => a.status === 'draft').length,
    sent: applications.filter(a => a.status === 'sent').length,
    interviews: applications.filter(a => a.status === 'interview').length
  }

  // Dashboard View
  if (view === 'dashboard') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-900 via-purple-900 to-gray-900">
        {/* Header */}
        <header className="bg-white bg-opacity-10 backdrop-blur-md border-b border-white border-opacity-10">
          <div className="max-w-7xl mx-auto px-6 py-6 flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-white">JobCraft</h1>
              <p className="text-blue-100 text-sm mt-1">AI-Powered Job Application Assistant</p>
            </div>
            <div className="flex gap-3">
              <Button
                onClick={() => setShowProfileDialog(true)}
                variant="outline"
                className="text-white border-white border-opacity-30 hover:bg-white hover:bg-opacity-10"
              >
                Profile Settings
              </Button>
              <Button
                onClick={() => {
                  setJobDescription('')
                  setGeneratedContent('')
                  setView('creator')
                }}
                className="bg-gradient-to-r from-blue-500 to-purple-600 text-white hover:from-blue-600 hover:to-purple-700"
              >
                <Plus className="w-4 h-4 mr-2" />
                Create New Application
              </Button>
            </div>
          </div>
        </header>

        {/* Alert */}
        {alert.show && (
          <div className={`mx-6 mt-6 p-4 rounded-lg flex gap-3 ${
            alert.type === 'success' ? 'bg-green-500 bg-opacity-20 text-green-100' :
            alert.type === 'error' ? 'bg-red-500 bg-opacity-20 text-red-100' :
            'bg-blue-500 bg-opacity-20 text-blue-100'
          }`}>
            {alert.type === 'success' && <Check className="w-5 h-5 flex-shrink-0" />}
            {alert.type === 'error' && <AlertCircle className="w-5 h-5 flex-shrink-0" />}
            {alert.type === 'info' && <AlertCircle className="w-5 h-5 flex-shrink-0" />}
            {alert.message}
          </div>
        )}

        {/* Main Content */}
        <main className="max-w-7xl mx-auto px-6 py-8">
          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
            <Card className="bg-white bg-opacity-10 border-white border-opacity-20 backdrop-blur-md">
              <CardContent className="pt-6">
                <div className="text-center">
                  <div className="text-4xl font-bold text-white mb-2">{stats.total}</div>
                  <p className="text-blue-100 text-sm">Total Applications</p>
                </div>
              </CardContent>
            </Card>
            <Card className="bg-white bg-opacity-10 border-white border-opacity-20 backdrop-blur-md">
              <CardContent className="pt-6">
                <div className="text-center">
                  <div className="text-4xl font-bold text-yellow-300 mb-2">{stats.drafts}</div>
                  <p className="text-blue-100 text-sm">Draft Applications</p>
                </div>
              </CardContent>
            </Card>
            <Card className="bg-white bg-opacity-10 border-white border-opacity-20 backdrop-blur-md">
              <CardContent className="pt-6">
                <div className="text-center">
                  <div className="text-4xl font-bold text-cyan-300 mb-2">{stats.sent}</div>
                  <p className="text-blue-100 text-sm">Sent Applications</p>
                </div>
              </CardContent>
            </Card>
            <Card className="bg-white bg-opacity-10 border-white border-opacity-20 backdrop-blur-md">
              <CardContent className="pt-6">
                <div className="text-center">
                  <div className="text-4xl font-bold text-green-300 mb-2">{stats.interviews}</div>
                  <p className="text-blue-100 text-sm">Interviews</p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Applications List */}
          <div>
            <h2 className="text-2xl font-bold text-white mb-6">Recent Applications</h2>
            {applications.length === 0 ? (
              <Card className="bg-white bg-opacity-10 border-white border-opacity-20 backdrop-blur-md">
                <CardContent className="pt-12 pb-12 text-center">
                  <p className="text-blue-100 mb-4">No applications yet. Create your first one!</p>
                  <Button
                    onClick={() => {
                      setJobDescription('')
                      setGeneratedContent('')
                      setView('creator')
                    }}
                    className="bg-gradient-to-r from-blue-500 to-purple-600 text-white hover:from-blue-600 hover:to-purple-700"
                  >
                    Create Application
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {applications.map(app => (
                  <Card
                    key={app.id}
                    onClick={() => {
                      setSelectedApp(app)
                      setView('detail')
                    }}
                    className="bg-white bg-opacity-10 border-white border-opacity-20 backdrop-blur-md hover:bg-opacity-15 cursor-pointer transition-all"
                  >
                    <CardHeader>
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <CardTitle className="text-white">{app.role}</CardTitle>
                          <CardDescription className="text-blue-200">{app.company}</CardDescription>
                        </div>
                        <Badge className={`${getStatusColor(app.status)}`}>
                          {app.status}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        <div>
                          <p className="text-xs text-blue-200 mb-1">Type</p>
                          <p className="text-sm text-white">{getContentTypeLabel(app.contentType)}</p>
                        </div>
                        <div>
                          <p className="text-xs text-blue-200 mb-1">Generated</p>
                          <p className="text-sm text-white">{app.createdAt}</p>
                        </div>
                        {app.metadata && (
                          <div>
                            <p className="text-xs text-blue-200 mb-1">Match</p>
                            <p className="text-sm text-white">{app.metadata.matchPercentage}% ({app.metadata.matchedRequirements}/{app.metadata.totalRequirements})</p>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </main>

        {/* Profile Settings Dialog */}
        <Dialog open={showProfileDialog} onOpenChange={setShowProfileDialog}>
          <DialogContent className="bg-gray-900 border-white border-opacity-20 text-white max-h-96 overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Profile Settings</DialogTitle>
              <DialogDescription className="text-gray-400">Update your information for better personalization</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label className="text-gray-300">Full Name</Label>
                <Input
                  value={tempProfile.name}
                  onChange={e => setTempProfile({ ...tempProfile, name: e.target.value })}
                  className="bg-gray-800 border-gray-700 text-white mt-1"
                  placeholder="Your name"
                />
              </div>
              <div>
                <Label className="text-gray-300">Email</Label>
                <Input
                  value={tempProfile.email}
                  onChange={e => setTempProfile({ ...tempProfile, email: e.target.value })}
                  className="bg-gray-800 border-gray-700 text-white mt-1"
                  placeholder="your@email.com"
                />
              </div>
              <div>
                <Label className="text-gray-300">Phone</Label>
                <Input
                  value={tempProfile.phone}
                  onChange={e => setTempProfile({ ...tempProfile, phone: e.target.value })}
                  className="bg-gray-800 border-gray-700 text-white mt-1"
                  placeholder="+1 (555) 123-4567"
                />
              </div>
              <div>
                <Label className="text-gray-300">LinkedIn URL</Label>
                <Input
                  value={tempProfile.linkedIn}
                  onChange={e => setTempProfile({ ...tempProfile, linkedIn: e.target.value })}
                  className="bg-gray-800 border-gray-700 text-white mt-1"
                  placeholder="linkedin.com/in/..."
                />
              </div>
              <div>
                <Label className="text-gray-300">Portfolio/Website</Label>
                <Input
                  value={tempProfile.portfolio}
                  onChange={e => setTempProfile({ ...tempProfile, portfolio: e.target.value })}
                  className="bg-gray-800 border-gray-700 text-white mt-1"
                  placeholder="yourwebsite.com"
                />
              </div>
              <div>
                <Label className="text-gray-300">Years of Experience</Label>
                <Select value={tempProfile.yearsOfExperience} onValueChange={value => setTempProfile({ ...tempProfile, yearsOfExperience: value })}>
                  <SelectTrigger className="bg-gray-800 border-gray-700 text-white mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-gray-800 border-gray-700">
                    <SelectItem value="0-1">0-1 years</SelectItem>
                    <SelectItem value="1-3">1-3 years</SelectItem>
                    <SelectItem value="3-5">3-5 years</SelectItem>
                    <SelectItem value="5+">5+ years</SelectItem>
                    <SelectItem value="10+">10+ years</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-gray-300">Skills (comma-separated)</Label>
                <Input
                  value={tempProfile.skills.join(', ')}
                  onChange={e => setTempProfile({ ...tempProfile, skills: e.target.value.split(',').map(s => s.trim()) })}
                  className="bg-gray-800 border-gray-700 text-white mt-1"
                  placeholder="React, Node.js, TypeScript..."
                />
              </div>
              <div>
                <Label className="text-gray-300">Professional Experience</Label>
                <Textarea
                  value={tempProfile.experience}
                  onChange={e => setTempProfile({ ...tempProfile, experience: e.target.value })}
                  className="bg-gray-800 border-gray-700 text-white mt-1"
                  placeholder="Describe your professional background..."
                  rows={3}
                />
              </div>
              <div>
                <Label className="text-gray-300">Career Goals</Label>
                <Textarea
                  value={tempProfile.careerGoals}
                  onChange={e => setTempProfile({ ...tempProfile, careerGoals: e.target.value })}
                  className="bg-gray-800 border-gray-700 text-white mt-1"
                  placeholder="What are your career aspirations?"
                  rows={3}
                />
              </div>
            </div>
            <div className="flex gap-2 justify-end mt-6">
              <Button variant="outline" onClick={() => setShowProfileDialog(false)} className="text-white border-gray-700">
                Cancel
              </Button>
              <Button onClick={updateProfile} className="bg-gradient-to-r from-blue-500 to-purple-600 text-white hover:from-blue-600 hover:to-purple-700">
                Save Changes
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation */}
        <AlertDialog open={!!deleteAppId} onOpenChange={open => !open && setDeleteAppId(null)}>
          <AlertDialogContent className="bg-gray-900 border-white border-opacity-20">
            <AlertDialogHeader>
              <AlertDialogTitle className="text-white">Delete Application?</AlertDialogTitle>
              <AlertDialogDescription>This action cannot be undone. The application draft will be permanently deleted.</AlertDialogDescription>
            </AlertDialogHeader>
            <div className="flex gap-2 justify-end">
              <AlertDialogCancel className="text-white border-gray-700">Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => deleteAppId && deleteApplication(deleteAppId)}
                className="bg-red-600 hover:bg-red-700"
              >
                Delete
              </AlertDialogAction>
            </div>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    )
  }

  // Creator View
  if (view === 'creator') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-900 via-purple-900 to-gray-900">
        {/* Header */}
        <header className="bg-white bg-opacity-10 backdrop-blur-md border-b border-white border-opacity-10">
          <div className="max-w-7xl mx-auto px-6 py-6 flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-white">JobCraft</h1>
              <p className="text-blue-100 text-sm mt-1">Create New Application</p>
            </div>
            <Button
              onClick={() => setView('dashboard')}
              variant="outline"
              className="text-white border-white border-opacity-30 hover:bg-white hover:bg-opacity-10"
            >
              Back to Dashboard
            </Button>
          </div>
        </header>

        {/* Alert */}
        {alert.show && (
          <div className={`mx-6 mt-6 p-4 rounded-lg flex gap-3 ${
            alert.type === 'success' ? 'bg-green-500 bg-opacity-20 text-green-100' :
            alert.type === 'error' ? 'bg-red-500 bg-opacity-20 text-red-100' :
            'bg-blue-500 bg-opacity-20 text-blue-100'
          }`}>
            {alert.type === 'success' && <Check className="w-5 h-5 flex-shrink-0" />}
            {alert.type === 'error' && <AlertCircle className="w-5 h-5 flex-shrink-0" />}
            {alert.type === 'info' && <AlertCircle className="w-5 h-5 flex-shrink-0" />}
            {alert.message}
          </div>
        )}

        {/* Main Content */}
        <main className="max-w-7xl mx-auto px-6 py-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Left Panel - Input */}
            <div className="space-y-6">
              <Card className="bg-white bg-opacity-10 border-white border-opacity-20 backdrop-blur-md">
                <CardHeader>
                  <CardTitle className="text-white">Job Description</CardTitle>
                  <CardDescription className="text-blue-200">Paste or upload the job description</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Textarea
                    value={jobDescription}
                    onChange={e => setJobDescription(e.target.value)}
                    placeholder="Paste the complete job description here..."
                    className="bg-gray-800 border-gray-700 text-white min-h-64 resize-none"
                  />
                  <div className="text-xs text-blue-300">
                    {jobDescription.length} characters
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-white bg-opacity-10 border-white border-opacity-20 backdrop-blur-md">
                <CardHeader>
                  <CardTitle className="text-white">Application Type</CardTitle>
                  <CardDescription className="text-blue-200">Choose what you want to generate</CardDescription>
                </CardHeader>
                <CardContent>
                  <RadioGroup value={contentType} onValueChange={value => setContentType(value as any)}>
                    <div className="space-y-3">
                      <div className="flex items-center space-x-2 p-3 rounded-lg hover:bg-white hover:bg-opacity-5">
                        <RadioGroupItem value="cover_letter" id="cover" />
                        <Label htmlFor="cover" className="text-white cursor-pointer flex-1">Cover Letter</Label>
                      </div>
                      <div className="flex items-center space-x-2 p-3 rounded-lg hover:bg-white hover:bg-opacity-5">
                        <RadioGroupItem value="linkedin_message" id="linkedin" />
                        <Label htmlFor="linkedin" className="text-white cursor-pointer flex-1">LinkedIn Message</Label>
                      </div>
                      <div className="flex items-center space-x-2 p-3 rounded-lg hover:bg-white hover:bg-opacity-5">
                        <RadioGroupItem value="email_outreach" id="email" />
                        <Label htmlFor="email" className="text-white cursor-pointer flex-1">Email Outreach</Label>
                      </div>
                    </div>
                  </RadioGroup>
                </CardContent>
              </Card>

              {generatedContent && (
                <Accordion type="single" collapsible className="bg-white bg-opacity-10 border border-white border-opacity-20 rounded-lg">
                  <AccordionItem value="options" className="border-none">
                    <AccordionTrigger className="text-white hover:no-underline px-6 py-4">
                      Regenerate Options
                    </AccordionTrigger>
                    <AccordionContent className="px-6 pb-4 space-y-4">
                      <div>
                        <Label className="text-gray-300">Tone</Label>
                        <Select value={regenerateOptions.tone} onValueChange={value => setRegenerateOptions({ ...regenerateOptions, tone: value })}>
                          <SelectTrigger className="bg-gray-800 border-gray-700 text-white mt-1">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className="bg-gray-800 border-gray-700">
                            <SelectItem value="professional">Professional</SelectItem>
                            <SelectItem value="casual">Casual</SelectItem>
                            <SelectItem value="formal">Formal</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label className="text-gray-300">Length</Label>
                        <Select value={regenerateOptions.length} onValueChange={value => setRegenerateOptions({ ...regenerateOptions, length: value })}>
                          <SelectTrigger className="bg-gray-800 border-gray-700 text-white mt-1">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className="bg-gray-800 border-gray-700">
                            <SelectItem value="concise">Concise</SelectItem>
                            <SelectItem value="detailed">Detailed</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <Button
                        onClick={generateContent}
                        disabled={isGenerating}
                        className="w-full bg-purple-600 hover:bg-purple-700 text-white"
                      >
                        {isGenerating && <Loader className="w-4 h-4 mr-2 animate-spin" />}
                        Regenerate
                      </Button>
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              )}
            </div>

            {/* Right Panel - Output */}
            <div className="space-y-6">
              {!generatedContent ? (
                <Card className="bg-white bg-opacity-10 border-white border-opacity-20 backdrop-blur-md h-96 flex items-center justify-center">
                  <div className="text-center">
                    <Eye className="w-12 h-12 text-blue-300 mx-auto mb-4 opacity-50" />
                    <p className="text-blue-100 mb-6">Generated content will appear here</p>
                    <Button
                      onClick={generateContent}
                      disabled={isGenerating || !jobDescription.trim()}
                      className="bg-gradient-to-r from-blue-500 to-purple-600 text-white hover:from-blue-600 hover:to-purple-700"
                    >
                      {isGenerating && <Loader className="w-4 h-4 mr-2 animate-spin" />}
                      {isGenerating ? 'Generating...' : 'Generate Content'}
                    </Button>
                  </div>
                </Card>
              ) : (
                <>
                  <Card className="bg-white bg-opacity-10 border-white border-opacity-20 backdrop-blur-md">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                      <CardTitle className="text-white">Generated Content</CardTitle>
                      <Badge className="bg-green-500 bg-opacity-20 text-green-100 border-0">Ready</Badge>
                    </CardHeader>
                    <CardContent>
                      <ScrollArea className="h-96 w-full rounded-lg bg-gray-900 bg-opacity-50 p-4 border border-gray-700">
                        <p className="text-gray-100 whitespace-pre-wrap text-sm leading-relaxed">{generatedContent}</p>
                      </ScrollArea>
                    </CardContent>
                  </Card>

                  <div className="flex flex-col gap-2">
                    <Button
                      onClick={() => copyToClipboard(generatedContent)}
                      className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                    >
                      <Copy className="w-4 h-4 mr-2" />
                      Copy to Clipboard
                    </Button>
                    <Button
                      onClick={() => downloadAsFile(generatedContent, `${contentType.replace('_', '-')}-${Date.now()}.txt`)}
                      className="w-full bg-cyan-600 hover:bg-cyan-700 text-white"
                    >
                      <Download className="w-4 h-4 mr-2" />
                      Download
                    </Button>
                    <Button
                      onClick={saveApplication}
                      className="w-full bg-gradient-to-r from-green-500 to-emerald-600 text-white hover:from-green-600 hover:to-emerald-700"
                    >
                      Save Application
                    </Button>
                  </div>
                </>
              )}
            </div>
          </div>
        </main>
      </div>
    )
  }

  // Detail View
  if (view === 'detail' && selectedApp) {
    const [isEditing, setIsEditing] = useState(false)
    const [editedContent, setEditedContent] = useState(selectedApp.generatedContent)
    const [editedStatus, setEditedStatus] = useState(selectedApp.status)

    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-900 via-purple-900 to-gray-900">
        {/* Header */}
        <header className="bg-white bg-opacity-10 backdrop-blur-md border-b border-white border-opacity-10">
          <div className="max-w-5xl mx-auto px-6 py-6 flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-white">{selectedApp.role}</h1>
              <p className="text-blue-100 text-sm mt-1">{selectedApp.company} • {selectedApp.createdAt}</p>
            </div>
            <Button
              onClick={() => {
                setSelectedApp(null)
                setView('dashboard')
              }}
              variant="outline"
              className="text-white border-white border-opacity-30 hover:bg-white hover:bg-opacity-10"
            >
              Back to Dashboard
            </Button>
          </div>
        </header>

        {/* Alert */}
        {alert.show && (
          <div className={`mx-6 mt-6 p-4 rounded-lg flex gap-3 ${
            alert.type === 'success' ? 'bg-green-500 bg-opacity-20 text-green-100' :
            alert.type === 'error' ? 'bg-red-500 bg-opacity-20 text-red-100' :
            'bg-blue-500 bg-opacity-20 text-blue-100'
          }`}>
            {alert.type === 'success' && <Check className="w-5 h-5 flex-shrink-0" />}
            {alert.type === 'error' && <AlertCircle className="w-5 h-5 flex-shrink-0" />}
            {alert.type === 'info' && <AlertCircle className="w-5 h-5 flex-shrink-0" />}
            {alert.message}
          </div>
        )}

        {/* Main Content */}
        <main className="max-w-5xl mx-auto px-6 py-8">
          <Tabs defaultValue="content" className="space-y-6">
            <TabsList className="bg-white bg-opacity-10 border-white border-opacity-20 p-1">
              <TabsTrigger value="content" className="text-white">Application Content</TabsTrigger>
              <TabsTrigger value="details" className="text-white">Details</TabsTrigger>
              <TabsTrigger value="jobdesc" className="text-white">Job Description</TabsTrigger>
            </TabsList>

            {/* Content Tab */}
            <TabsContent value="content">
              <Card className="bg-white bg-opacity-10 border-white border-opacity-20 backdrop-blur-md">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
                  <div>
                    <CardTitle className="text-white">Generated Content</CardTitle>
                    <CardDescription className="text-blue-200">Type: {getContentTypeLabel(selectedApp.contentType)}</CardDescription>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      onClick={() => setIsEditing(!isEditing)}
                      size="sm"
                      variant="outline"
                      className="text-white border-white border-opacity-30 hover:bg-white hover:bg-opacity-10"
                    >
                      <Edit2 className="w-4 h-4 mr-2" />
                      {isEditing ? 'Done' : 'Edit'}
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {isEditing ? (
                    <Textarea
                      value={editedContent}
                      onChange={e => setEditedContent(e.target.value)}
                      className="bg-gray-800 border-gray-700 text-white min-h-96 resize-none"
                    />
                  ) : (
                    <ScrollArea className="h-96 w-full rounded-lg bg-gray-900 bg-opacity-50 p-4 border border-gray-700">
                      <p className="text-gray-100 whitespace-pre-wrap text-sm leading-relaxed">{editedContent}</p>
                    </ScrollArea>
                  )}

                  {isEditing && (
                    <div className="flex gap-2 justify-end">
                      <Button
                        onClick={() => {
                          setEditedContent(selectedApp.generatedContent)
                          setIsEditing(false)
                        }}
                        variant="outline"
                        className="text-white border-gray-700"
                      >
                        Cancel
                      </Button>
                      <Button
                        onClick={() => {
                          updateApplication({ ...selectedApp, generatedContent: editedContent })
                          setIsEditing(false)
                        }}
                        className="bg-green-600 hover:bg-green-700 text-white"
                      >
                        Save Changes
                      </Button>
                    </div>
                  )}

                  {!isEditing && (
                    <div className="flex gap-2 pt-4">
                      <Button
                        onClick={() => copyToClipboard(editedContent)}
                        className="flex-1 bg-blue-600 hover:bg-blue-700 text-white"
                      >
                        <Copy className="w-4 h-4 mr-2" />
                        Copy
                      </Button>
                      <Button
                        onClick={() => downloadAsFile(editedContent, `${selectedApp.contentType.replace('_', '-')}-${selectedApp.id}.txt`)}
                        className="flex-1 bg-cyan-600 hover:bg-cyan-700 text-white"
                      >
                        <Download className="w-4 h-4 mr-2" />
                        Download
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Details Tab */}
            <TabsContent value="details">
              <Card className="bg-white bg-opacity-10 border-white border-opacity-20 backdrop-blur-md">
                <CardHeader>
                  <CardTitle className="text-white">Application Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <Label className="text-blue-200 text-xs mb-2 block">Status</Label>
                      <Select value={editedStatus} onValueChange={setEditedStatus}>
                        <SelectTrigger className="bg-gray-800 border-gray-700 text-white">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-gray-800 border-gray-700">
                          <SelectItem value="draft">Draft</SelectItem>
                          <SelectItem value="sent">Sent</SelectItem>
                          <SelectItem value="interview">Interview</SelectItem>
                        </SelectContent>
                      </Select>
                      {editedStatus !== selectedApp.status && (
                        <Button
                          onClick={() => updateApplication({ ...selectedApp, status: editedStatus as any })}
                          size="sm"
                          className="mt-2 bg-purple-600 hover:bg-purple-700 text-white w-full"
                        >
                          Update Status
                        </Button>
                      )}
                    </div>
                    <div>
                      <Label className="text-blue-200 text-xs mb-2 block">Content Type</Label>
                      <p className="text-white">{getContentTypeLabel(selectedApp.contentType)}</p>
                    </div>
                    <div>
                      <Label className="text-blue-200 text-xs mb-2 block">Created</Label>
                      <p className="text-white">{selectedApp.createdAt}</p>
                    </div>
                    <div>
                      <Label className="text-blue-200 text-xs mb-2 block">Last Updated</Label>
                      <p className="text-white">{selectedApp.updatedAt}</p>
                    </div>
                  </div>

                  {selectedApp.metadata && (
                    <>
                      <Separator className="bg-white bg-opacity-10" />
                      <div>
                        <h3 className="text-white font-semibold mb-4">Generation Analytics</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="bg-gray-800 bg-opacity-50 p-4 rounded-lg">
                            <p className="text-blue-200 text-xs mb-1">Match Score</p>
                            <p className="text-2xl font-bold text-green-300">{selectedApp.metadata.matchPercentage}%</p>
                            <p className="text-xs text-gray-400 mt-1">{selectedApp.metadata.matchedRequirements} of {selectedApp.metadata.totalRequirements} requirements</p>
                          </div>
                          <div className="bg-gray-800 bg-opacity-50 p-4 rounded-lg">
                            <p className="text-blue-200 text-xs mb-1">Generation Settings</p>
                            <p className="text-sm text-white">Tone: <span className="capitalize text-green-300">{selectedApp.metadata.tone}</span></p>
                            <p className="text-sm text-white">Length: <span className="capitalize text-green-300">{selectedApp.metadata.length}</span></p>
                          </div>
                        </div>

                        {selectedApp.metadata.keySkillsHighlighted.length > 0 && (
                          <div className="mt-4">
                            <p className="text-blue-200 text-xs mb-2">Key Skills Highlighted</p>
                            <div className="flex flex-wrap gap-2">
                              {selectedApp.metadata.keySkillsHighlighted.map(skill => (
                                <Badge key={skill} className="bg-purple-500 bg-opacity-30 text-purple-200 border-0">
                                  {skill}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </>
                  )}

                  <Separator className="bg-white bg-opacity-10" />
                  <div>
                    <Button
                      onClick={() => setDeleteAppId(selectedApp.id)}
                      variant="destructive"
                      className="w-full bg-red-600 hover:bg-red-700"
                    >
                      <Trash2 className="w-4 h-4 mr-2" />
                      Delete Application
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Job Description Tab */}
            <TabsContent value="jobdesc">
              <Card className="bg-white bg-opacity-10 border-white border-opacity-20 backdrop-blur-md">
                <CardHeader>
                  <CardTitle className="text-white">Original Job Description</CardTitle>
                </CardHeader>
                <CardContent>
                  <ScrollArea className="h-96 w-full rounded-lg bg-gray-900 bg-opacity-50 p-4 border border-gray-700">
                    <p className="text-gray-100 whitespace-pre-wrap text-sm">{selectedApp.jobDescription}</p>
                  </ScrollArea>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </main>

        {/* Delete Confirmation */}
        <AlertDialog open={!!deleteAppId} onOpenChange={open => !open && setDeleteAppId(null)}>
          <AlertDialogContent className="bg-gray-900 border-white border-opacity-20">
            <AlertDialogHeader>
              <AlertDialogTitle className="text-white">Delete Application?</AlertDialogTitle>
              <AlertDialogDescription>This action cannot be undone. The application will be permanently deleted.</AlertDialogDescription>
            </AlertDialogHeader>
            <div className="flex gap-2 justify-end">
              <AlertDialogCancel className="text-white border-gray-700">Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  deleteApplication(selectedApp.id)
                  setDeleteAppId(null)
                }}
                className="bg-red-600 hover:bg-red-700"
              >
                Delete
              </AlertDialogAction>
            </div>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    )
  }

  return null
}
