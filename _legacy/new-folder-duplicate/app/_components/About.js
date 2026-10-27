import Image from 'next/image'
import Link from 'next/link'
const About = () => {
    return (
        <section>
            <div>
                <Image
                    src="/opening.jpg"
                    alt="Home Logo"
                    className='w-full pr-[19%]'
                    width={700}
                    height={700}
                />
            </div>
            <div>
                <h3>Welcome to KnowledgeWave E-Learning centre</h3>
                <p>Here We guide to the Best Online Courses, E-Learning advice, and Technology and Resources for education and Training.</p>
                <Link href="#">Know More</Link>
            </div>
        </section>
    )
}
export default About;