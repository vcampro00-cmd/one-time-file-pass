import React from 'react'
import { Body, Button, Container, Head, Heading, Html, Preview, Section, Text } from '@react-email/components'
import type { TemplateEntry } from './registry'

interface Props {
  device?: string
  source?: string
  client?: string | null
  udid?: string
  panelUrl?: string
}

const NewDeviceEmail = ({ device, source, client, udid, panelUrl }: Props) => (
  <Html lang="fr" dir="ltr">
    <Head />
    <Preview>{`Nouvel appareil à certifier — ${device ?? 'iPhone'}`}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Text style={brand}>VCAMPRO INSTALLER</Text>
        <Heading style={heading}>Nouvel appareil à certifier</Heading>
        <Text style={text}>Un nouvel iPhone attend sa certification.</Text>
        <Section style={box}>
          <Text style={row}><strong>Appareil :</strong> {device ?? 'iPhone'}</Text>
          {source ? <Text style={row}><strong>Origine :</strong> {source}</Text> : null}
          {client ? <Text style={row}><strong>Client :</strong> {client}</Text> : null}
          {udid ? <Text style={mono}>{udid}</Text> : null}
        </Section>
        {panelUrl ? <Button href={panelUrl} style={button}>Ouvrir le panneau</Button> : null}
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: NewDeviceEmail,
  subject: (data: Record<string, any>) => `Nouvel appareil à certifier — ${data['device'] ?? 'iPhone'}`,
  displayName: 'Nouvel appareil à certifier',
  // The owner's notification inbox: this notice never goes to anyone else.
  to: 'vcampro00@gmail.com',
  previewData: { device: 'IPHONE 11 · CHIP 12.1 · IOS 18.5', source: 'Revendeur SB', client: 'Paul Martin', udid: '00008030-001A2B3C4D5E802E', panelUrl: 'https://vcamproinstaller.com/painel' },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: 'Arial, Helvetica, sans-serif' }
const container = { padding: '24px 25px', maxWidth: '520px' }
const brand = { fontSize: '12px', letterSpacing: '2px', fontWeight: 700, color: '#3f7d00', margin: '0 0 8px' }
const heading = { fontSize: '22px', color: '#0a0a0a', margin: '0 0 12px' }
const text = { fontSize: '15px', color: '#333333', margin: '0 0 16px' }
const box = { border: '1px solid #d9e8c4', borderRadius: '6px', padding: '12px 16px', margin: '0 0 20px', backgroundColor: '#f7fbf0' }
const row = { fontSize: '15px', color: '#0a0a0a', margin: '4px 0' }
const mono = { fontFamily: 'Menlo, Consolas, monospace', fontSize: '14px', color: '#0a0a0a', margin: '10px 0 2px', wordBreak: 'break-all' as const }
const button = { backgroundColor: '#0a0a0a', color: '#a6ff00', padding: '12px 20px', borderRadius: '6px', fontSize: '15px', fontWeight: 700, textDecoration: 'none' }
