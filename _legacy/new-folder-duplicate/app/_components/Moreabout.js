import Image from 'next/image'
import Link from 'next/link'
const Moreabout = () => {
    return (
        <section>
            <div>
                <h1>Welcome to KnowledgeWave E-Learning Centre</h1>
                <p>Here We guide to the Best Online Courses, E-Learning advice, and Technology and Resources for education and Training.</p>
                <div>
                    <div>
                        <Image
                            src="/opening.jpg"
                            alt="Home Logo"
                            className='w-full pr-[19%]'
                            width={700}
                            height={700}
                        />
                        <div>
                            <h4>Safe & Secured</h4>
                            <p>Safe and Secured our Services and every Step of process.</p>
                        </div>
                    </div>
                    <div>
                        <Image
                            src="/opening.jpg"
                            alt="Home Logo"
                            className='w-full pr-[19%]'
                            width={700}
                            height={700}
                        />
                        <div>
                            <h4>Highly Expert Instructors</h4>
                            <p>There are Coffee Shops, Sports, Restaurants, and a multitude of great Study.</p>
                        </div>
                    </div>
                </div>
            </div>
            <div>
                <Image
                    src="/opening.jpg"
                    alt="Home Logo"
                    className='w-full pr-[19%]'
                    width={700}
                    height={700}
                />
            </div>
        </section>
    )
}
export default Moreabout;