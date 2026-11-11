import Navbar from '../components/Navbar/navbar'
import Hero from '../sections/Hero/Hero'
import ProjectStats from '../sections/Projects/ProjectStats'
import Services from '../sections/Services/Services'
import About from "@/sections/About/About"
import Footer from '../components/Footer/Footer'
import Reveal from '../components/Reveal'
import WhatsAppButton from '../components/default/WhatsAppButton'

const HomePage = () => {
  return (
    <>
      <Navbar />

      <main>
        <Hero />
        <ProjectStats />
        <Reveal delay={0.2}>
          <Services />
        </Reveal>
        <Reveal delay={0.2}>
          <About />
        </Reveal>
      </main>
      <WhatsAppButton />
      <Footer />
    </>
  )
}

export default HomePage
