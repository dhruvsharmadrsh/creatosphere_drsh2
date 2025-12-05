import React, { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card'
import { Input, Label, FormField } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { Select } from '@/components/ui/select'
import { Spinner, LoadingSpinner } from '@/components/ui/spinner'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Progress } from '@/components/ui/progress'
import { Tooltip } from '@/components/ui/tooltip'
import { Sparkles, Heart, Star, Upload } from 'lucide-react'

export default function ComponentsDemo() {
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [selectedValue, setSelectedValue] = useState('')
  const [progress, setProgress] = useState(45)

  const selectOptions = [
    { value: 'option1', label: 'Option 1' },
    { value: 'option2', label: 'Option 2' },
    { value: 'option3', label: 'Option 3' },
  ]

  return (
    <div className="min-h-screen bg-background p-8">
      <div className="max-w-7xl mx-auto space-y-12">
        {/* Header */}
        <div className="text-center space-y-4">
          <h1 className="text-4xl font-bold gradient-text">UI Components Library</h1>
          <p className="text-muted-foreground">All reusable components for Creato-Sphere</p>
        </div>

        {/* Buttons */}
        <section className="space-y-4">
          <h2 className="text-2xl font-bold">Buttons</h2>
          <Card>
            <CardContent className="pt-6">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">Default</p>
                  <Button>Default Button</Button>
                </div>
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">Secondary</p>
                  <Button variant="secondary">Secondary</Button>
                </div>
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">Outline</p>
                  <Button variant="outline">Outline</Button>
                </div>
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">Destructive</p>
                  <Button variant="destructive">Destructive</Button>
                </div>
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">Ghost</p>
                  <Button variant="ghost">Ghost</Button>
                </div>
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">Gradient</p>
                  <Button variant="gradient">Gradient</Button>
                </div>
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">Loading</p>
                  <Button loading>Loading...</Button>
                </div>
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">With Icon</p>
                  <Button><Upload className="w-4 h-4 mr-2" />Upload</Button>
                </div>
              </div>
              
              <div className="mt-6 space-y-2">
                <p className="text-sm text-muted-foreground">Sizes</p>
                <div className="flex items-center gap-4">
                  <Button size="sm">Small</Button>
                  <Button size="default">Default</Button>
                  <Button size="lg">Large</Button>
                  <Button size="xl">Extra Large</Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Cards */}
        <section className="space-y-4">
          <h2 className="text-2xl font-bold">Cards</h2>
          <div className="grid md:grid-cols-3 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Simple Card</CardTitle>
                <CardDescription>This is a basic card component</CardDescription>
              </CardHeader>
              <CardContent>
                Card content goes here. You can put anything inside.
              </CardContent>
            </Card>

            <Card hover animate>
              <CardHeader>
                <CardTitle>Hoverable Card</CardTitle>
                <CardDescription>This card has hover effects</CardDescription>
              </CardHeader>
              <CardContent>
                Try hovering over this card!
              </CardContent>
              <CardFooter>
                <Button variant="outline" size="sm">Action</Button>
              </CardFooter>
            </Card>

            <Card className="bg-gradient-premium text-white border-0">
              <CardHeader>
                <CardTitle>Gradient Card</CardTitle>
                <CardDescription className="text-white/90">
                  Custom styled card
                </CardDescription>
              </CardHeader>
              <CardContent>
                This card has a gradient background.
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Inputs */}
        <section className="space-y-4">
          <h2 className="text-2xl font-bold">Inputs & Forms</h2>
          <Card>
            <CardContent className="pt-6 space-y-4">
              <FormField label="Project Name" required helperText="Enter a unique project name">
                <Input placeholder="My Awesome Project" />
              </FormField>

              <FormField label="Email" error="Invalid email format">
                <Input type="email" placeholder="email@example.com" error />
              </FormField>

              <FormField label="Description">
                <Input placeholder="Optional description" />
              </FormField>

              <div className="space-y-2">
                <Label>Select Option</Label>
                <Select
                  value={selectedValue}
                  onValueChange={setSelectedValue}
                  options={selectOptions}
                  placeholder="Choose an option"
                />
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Badges */}
        <section className="space-y-4">
          <h2 className="text-2xl font-bold">Badges</h2>
          <Card>
            <CardContent className="pt-6">
              <div className="flex flex-wrap gap-2">
                <Badge>Default</Badge>
                <Badge variant="secondary">Secondary</Badge>
                <Badge variant="success">Success</Badge>
                <Badge variant="warning">Warning</Badge>
                <Badge variant="destructive">Error</Badge>
                <Badge variant="info">Info</Badge>
                <Badge variant="outline">Outline</Badge>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Dialog */}
        <section className="space-y-4">
          <h2 className="text-2xl font-bold">Dialog</h2>
          <Card>
            <CardContent className="pt-6">
              <Button onClick={() => setIsDialogOpen(true)}>Open Dialog</Button>
              
              <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogContent onClose={() => setIsDialogOpen(false)}>
                  <DialogHeader>
                    <DialogTitle>Are you sure?</DialogTitle>
                    <DialogDescription>
                      This action cannot be undone. This will permanently delete your data.
                    </DialogDescription>
                  </DialogHeader>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button variant="destructive" onClick={() => setIsDialogOpen(false)}>
                      Delete
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </CardContent>
          </Card>
        </section>

        {/* Tabs */}
        <section className="space-y-4">
          <h2 className="text-2xl font-bold">Tabs</h2>
          <Card>
            <CardContent className="pt-6">
              <Tabs defaultValue="tab1">
                <TabsList>
                  <TabsTrigger value="tab1">Tab 1</TabsTrigger>
                  <TabsTrigger value="tab2">Tab 2</TabsTrigger>
                  <TabsTrigger value="tab3">Tab 3</TabsTrigger>
                </TabsList>
                <TabsContent value="tab1" tabValue="tab1">
                  <p className="text-muted-foreground mt-4">Content for Tab 1</p>
                </TabsContent>
                <TabsContent value="tab2" tabValue="tab2">
                  <p className="text-muted-foreground mt-4">Content for Tab 2</p>
                </TabsContent>
                <TabsContent value="tab3" tabValue="tab3">
                  <p className="text-muted-foreground mt-4">Content for Tab 3</p>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </section>

        {/* Progress */}
        <section className="space-y-4">
          <h2 className="text-2xl font-bold">Progress</h2>
          <Card>
            <CardContent className="pt-6 space-y-4">
              <div>
                <p className="text-sm text-muted-foreground mb-2">Default Progress</p>
                <Progress value={progress} />
              </div>
              
              <div>
                <p className="text-sm text-muted-foreground mb-2">With Label</p>
                <Progress value={progress} showLabel />
              </div>
              
              <div>
                <p className="text-sm text-muted-foreground mb-2">Different Sizes</p>
                <div className="space-y-2">
                  <Progress value={progress} size="sm" />
                  <Progress value={progress} size="default" />
                  <Progress value={progress} size="lg" />
                </div>
              </div>

              <div className="flex gap-2">
                <Button size="sm" onClick={() => setProgress(Math.max(0, progress - 10))}>
                  -10%
                </Button>
                <Button size="sm" onClick={() => setProgress(Math.min(100, progress + 10))}>
                  +10%
                </Button>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Spinner */}
        <section className="space-y-4">
          <h2 className="text-2xl font-bold">Spinners</h2>
          <Card>
            <CardContent className="pt-6">
              <div className="flex flex-wrap items-center gap-8">
                <div className="text-center">
                  <Spinner size="sm" />
                  <p className="text-xs text-muted-foreground mt-2">Small</p>
                </div>
                <div className="text-center">
                  <Spinner size="default" />
                  <p className="text-xs text-muted-foreground mt-2">Default</p>
                </div>
                <div className="text-center">
                  <Spinner size="lg" />
                  <p className="text-xs text-muted-foreground mt-2">Large</p>
                </div>
                <div className="text-center">
                  <Spinner size="xl" />
                  <p className="text-xs text-muted-foreground mt-2">Extra Large</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Tooltips */}
        <section className="space-y-4">
          <h2 className="text-2xl font-bold">Tooltips</h2>
          <Card>
            <CardContent className="pt-6">
              <div className="flex flex-wrap gap-4">
                <Tooltip content="Tooltip on top" side="top">
                  <Button variant="outline">Top</Button>
                </Tooltip>
                <Tooltip content="Tooltip on bottom" side="bottom">
                  <Button variant="outline">Bottom</Button>
                </Tooltip>
                <Tooltip content="Tooltip on left" side="left">
                  <Button variant="outline">Left</Button>
                </Tooltip>
                <Tooltip content="Tooltip on right" side="right">
                  <Button variant="outline">Right</Button>
                </Tooltip>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Icons with Components */}
        <section className="space-y-4">
          <h2 className="text-2xl font-bold">Components with Icons</h2>
          <Card>
            <CardContent className="pt-6">
              <div className="flex flex-wrap gap-2">
                <Button><Sparkles className="w-4 h-4 mr-2" />Sparkles</Button>
                <Button variant="secondary"><Heart className="w-4 h-4 mr-2" />Like</Button>
                <Button variant="outline"><Star className="w-4 h-4 mr-2" />Favorite</Button>
                <Badge><Star className="w-3 h-3 mr-1" />Premium</Badge>
              </div>
            </CardContent>
          </Card>
        </section>
      </div>
    </div>
  )
}