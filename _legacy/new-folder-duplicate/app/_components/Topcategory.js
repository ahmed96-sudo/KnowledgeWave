import Image from 'next/image'
import Link from 'next/link'
const Topcategory = () => {
    return (
        <section>
            <div>
                <h1>Our Top Categories</h1>
                <p>Take High Quality Online Courses from the best Online Instructors around the world & Develop your Skills.</p>
            </div>
            <div>
                <div>
                    <Image
                        src="/opening.jpg"
                        alt="Home Logo"
                        className='w-full pr-[19%]'
                        width={700}
                        height={700}
                    />
                    <h3>Design</h3>
                    <Link href="#">View More</Link>
                </div>
                <div>
                    <Image
                        src="/opening.jpg"
                        alt="Home Logo"
                        className='w-full pr-[19%]'
                        width={700}
                        height={700}
                    />
                    <h3>Development</h3>
                    <Link href="#">View More</Link>
                </div>
                <div>
                    <Image
                        src="/opening.jpg"
                        alt="Home Logo"
                        className='w-full pr-[19%]'
                        width={700}
                        height={700}
                    />
                    <h3>Business</h3>
                    <Link href="#">View More</Link>
                </div>
                <div>
                    <Image
                        src="/opening.jpg"
                        alt="Home Logo"
                        className='w-full pr-[19%]'
                        width={700}
                        height={700}
                    />
                    <h3>Art & Culture</h3>
                    <Link href="#">View More</Link>
                </div>
            </div>
        </section>
    )
}
export default Topcategory;