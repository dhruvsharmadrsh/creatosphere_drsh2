import React, { useEffect, useRef } from 'react'
import { fabric } from 'fabric'

export default function FabricTest() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = new fabric.Canvas(canvasRef.current, {
      width: 800,
      height: 600,
      backgroundColor: '#f0f0f0'
    })

    // Add a rectangle
    const rect = new fabric.Rect({
      left: 100,
      top: 100,
      width: 200,
      height: 150,
      fill: '#8B5CF6'
    })
    canvas.add(rect)

    // Add text
    const text = new fabric.Text('Fabric.js Works!', {
      left: 120,
      top: 200,
      fontSize: 30,
      fill: '#000000'
    })
    canvas.add(text)

    return () => canvas.dispose()
  }, [])

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-4">Fabric.js Test</h1>
      <canvas ref={canvasRef} className="border-2 border-gray-300" />
    </div>
  )
}