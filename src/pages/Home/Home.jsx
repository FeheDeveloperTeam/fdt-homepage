import Seo from '../../components/Seo/Seo'
import Hero from '../../components/Hero/Hero'
import HomeStory from '../../components/HomeStory/HomeStory'
import { SEO_DATA } from '../../seoData'

function Home() {
  return (
    <>
      <Seo {...SEO_DATA['/']} path="/" />
      <Hero />
      <HomeStory />
    </>
  )
}

export default Home
