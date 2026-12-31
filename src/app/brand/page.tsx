import { BrandBagProvider } from '@/components/brand/BrandBagProvider';
import { BrandHeader } from '@/components/brand/BrandHeader';
import { BrandHero } from '@/components/brand/BrandHero';
import { BrandCollection } from '@/components/brand/BrandCollection';
import { BrandCraftStory } from '@/components/brand/BrandCraftStory';
import { BrandFooter } from '@/components/brand/BrandFooter';

export default function BrandPage() {
  return (
    <BrandBagProvider>
      <BrandHeader />
      <main>
        <BrandHero />
        <BrandCollection />
        <BrandCraftStory />
      </main>
      <BrandFooter />
    </BrandBagProvider>
  );
}
